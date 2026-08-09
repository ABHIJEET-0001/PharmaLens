/**
 * @fileoverview PharmaLens Business Analytics Controller
 * Anchored to Today: 2026-08-09
 */

"use strict";

window.PharmaLens = window.PharmaLens || {};

(function(namespace) {
    let currentAnalyticsRange = 30; // Default 30 Days

    // Cache elements
    let elements = {
        revenueTotal: null,
        avgBill: null,
        tbody: null,
        chartBars: null,
        selectorContainer: null
    };

    /**
     * Initializes components and binds listeners
     */
    function init() {
        cacheDOM();
        setupRangeButtons();
        updateAnalytics();

        // Reactive repaint on state update
        window.addEventListener("pharma:data-updated", updateAnalytics);
    }

    /**
     * Cache elements
     */
    function cacheDOM() {
        elements.revenueTotal = document.getElementById("anRevenueTotal");
        elements.avgBill = document.getElementById("anAvgBill");
        elements.tbody = document.getElementById("anProductPerformanceTable");
        elements.chartBars = document.getElementById("anChartBars");
        elements.selectorContainer = document.querySelector(".flex.bg-surface.border.border-outline-variant.rounded-lg.p-1");
    }

    /**
     * Binds date selector range clicks
     */
    function setupRangeButtons() {
        if (!elements.selectorContainer) return;

        const buttons = elements.selectorContainer.querySelectorAll("button");
        buttons.forEach(btn => {
            btn.addEventListener("click", () => {
                const text = btn.textContent.trim();
                if (text.includes("7D")) {
                    currentAnalyticsRange = 7;
                } else if (text.includes("30D")) {
                    currentAnalyticsRange = 30;
                } else if (text.includes("1Y")) {
                    currentAnalyticsRange = 365;
                } else {
                    const app = window.PharmaLens.App;
                    if (app) app.showToast("Custom date range filter selected.", "info");
                    return;
                }

                // Update tab selection classes
                buttons.forEach(b => {
                    b.className = "px-4 py-1.5 rounded-md font-label-caps text-label-caps text-on-surface-variant hover:bg-surface-container transition-colors";
                });
                btn.className = "px-4 py-1.5 rounded-md bg-white border border-outline-variant font-label-caps text-label-caps text-primary shadow-sm";

                updateAnalytics();
            });
        });
    }

    /**
     * Repaints earnings and logs based on cutoff parameters
     */
    function updateAnalytics() {
        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return;

        const sales = store.sales;
        const settings = store.settings;
        const today = new Date(window.PharmaLens.TODAY_DATE || window.TODAY_DATE);

        const cutoffDate = new Date(today);
        cutoffDate.setDate(today.getDate() - currentAnalyticsRange);

        const filteredSales = sales.filter(sale => {
            const saleDate = new Date(sale.date);
            return saleDate >= cutoffDate && saleDate <= today;
        });

        let totalRevenue = 0;
        filteredSales.forEach(s => {
            totalRevenue += s.total;
        });

        const avgBill = filteredSales.length > 0 ? (totalRevenue / filteredSales.length) : 0;

        const formatCurrency = (val) => {
            return settings.currency + val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        };

        if (elements.revenueTotal) elements.revenueTotal.textContent = formatCurrency(totalRevenue);
        if (elements.avgBill) elements.avgBill.textContent = formatCurrency(avgBill);

        renderProductPerformance(filteredSales);
        renderTrendBars(filteredSales);
    }

    /**
     * Compiles product units aggregates using DocumentFragment
     */
    function renderProductPerformance(filteredSales) {
        if (!elements.tbody) return;

        elements.tbody.innerHTML = "";

        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return;

        const productStats = {};
        
        store.medicines.forEach(m => {
            productStats[m.id] = {
                id: m.id,
                name: m.name,
                category: m.category,
                unitsSold: 0,
                revenue: 0,
                cost: 0
            };
        });

        filteredSales.forEach(sale => {
            sale.items.forEach(item => {
                if (productStats[item.medicineId]) {
                    productStats[item.medicineId].unitsSold += item.quantity;
                    productStats[item.medicineId].revenue += item.total;
                    
                    const med = store.medicines.find(m => m.id === item.medicineId);
                    if (med) {
                        productStats[item.medicineId].cost += (med.purchasePrice * item.quantity);
                    }
                }
            });
        });

        const statsList = Object.values(productStats).sort((a, b) => b.unitsSold - a.unitsSold);
        const fragment = document.createDocumentFragment();

        statsList.forEach(stat => {
            let marginPct = 0;
            if (stat.revenue > 0) {
                marginPct = Math.round(((stat.revenue - stat.cost) / stat.revenue) * 100);
            }

            const units = stat.unitsSold;
            const revVal = stat.revenue;
            
            let statusText = "Sufficient";
            let statusClass = "bg-secondary-container/30 text-secondary";
            
            if (units >= 50) {
                statusText = "Fast Moving";
                statusClass = "bg-[#ECFDF5] text-[#059669]";
            } else if (units === 0) {
                statusText = "Inactive";
                statusClass = "bg-surface-container text-on-surface-variant";
            } else if (units <= 10) {
                statusText = "Slow Moving";
                statusClass = "bg-error-container text-on-error-container";
            }

            const tr = document.createElement("tr");
            tr.className = "hover:bg-surface-container border-b border-outline-variant/30 border-l-2 border-transparent hover:border-secondary transition-all";
            tr.innerHTML = `
                <td class="py-3 px-6 font-medium text-primary">${stat.name}</td>
                <td class="py-3 px-6 text-on-surface-variant">${stat.category}</td>
                <td class="py-3 px-6 font-data-mono text-right">${units.toLocaleString()}</td>
                <td class="py-3 px-6 font-data-mono text-right">₹${revVal.toFixed(2)}</td>
                <td class="py-3 px-6 font-data-mono text-right text-on-tertiary-container">${marginPct}%</td>
                <td class="py-3 px-6 text-center">
                    <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${statusClass}">${statusText}</span>
                </td>
            `;
            fragment.appendChild(tr);
        });

        elements.tbody.appendChild(fragment);
    }

    /**
     * Group sales history into segments and adjusts chart bar heights
     */
    function renderTrendBars(filteredSales) {
        if (!elements.chartBars) return;

        elements.chartBars.innerHTML = "";
        
        const segments = 7;
        const totals = Array(segments).fill(0);
        const segmentDays = Math.ceil(currentAnalyticsRange / segments);
        
        const today = new Date(window.PharmaLens.TODAY_DATE || window.TODAY_DATE);
        
        for (let i = 0; i < segments; i++) {
            const segEnd = new Date(today);
            segEnd.setDate(today.getDate() - (i * segmentDays));
            const segStart = new Date(today);
            segStart.setDate(today.getDate() - ((i + 1) * segmentDays));

            const segmentSales = filteredSales.filter(s => {
                const d = new Date(s.date);
                return d > segStart && d <= segEnd;
            });

            totals[segments - 1 - i] = segmentSales.reduce((sum, s) => sum + s.total, 0);
        }

        const maxVal = Math.max(1000, ...totals);
        const fragment = document.createDocumentFragment();
        
        totals.forEach((total, idx) => {
            const heightPct = Math.max(8, (total / maxVal) * 100);
            const isLast = idx === segments - 1;
            
            const bar = document.createElement("div");
            bar.className = `w-1/12 ${isLast ? 'bg-[#006591]' : 'bg-[#89ceff]/30 hover:bg-[#89ceff]/60'} rounded-t-sm transition-all duration-150 cursor-pointer relative group`;
            bar.style.height = `${heightPct}%`;
            bar.innerHTML = `
                <div class="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-20">₹${total.toFixed(0)}</div>
            `;
            fragment.appendChild(bar);
        });

        elements.chartBars.appendChild(fragment);
    }

    // Run initialization
    document.addEventListener("DOMContentLoaded", init);

})(window.PharmaLens.Analytics = window.PharmaLens.Analytics || {});
