/**
 * @fileoverview PharmaLens Dashboard Controller Script
 * Anchored to Today: 2026-08-09
 */

"use strict";

window.PharmaLens = window.PharmaLens || {};

(function(namespace) {
    let activeChart = null;

    // Cache elements
    let elements = {
        dbRevenue: null,
        dbProfit: null,
        dbBills: null,
        dbLowStock: null,
        insightsList: null
    };

    /**
     * Initializes widgets, charts, and listeners on load
     */
    function init() {
        cacheDOM();
        renderDashboard();

        // Reactive repaint on state update
        window.addEventListener("pharma:data-updated", renderDashboard);
    }

    /**
     * Cache page elements to prevent repeated DOM scans
     */
    function cacheDOM() {
        elements.dbRevenue = document.getElementById("dbRevenue");
        elements.dbProfit = document.getElementById("dbProfit");
        elements.dbBills = document.getElementById("dbBills");
        elements.dbLowStock = document.getElementById("dbLowStock");
        elements.insightsList = document.querySelector(".bg-primary-container ul");
    }

    /**
     * Main redraw trigger
     */
    function renderDashboard() {
        updateWidgets();
        initChart();
        updateInsights();
    }

    /**
     * Recalculates metrics totals from storage logs
     */
    function updateWidgets() {
        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return;

        const sales = store.sales;
        const medicines = store.medicines;
        const settings = store.settings;

        let totalRevenue = 0;
        let totalProfit = 0;
        const totalBills = sales.length;

        sales.forEach(sale => {
            totalRevenue += sale.total;
            totalProfit += sale.profit;
        });

        let lowStockCount = 0;
        medicines.forEach(med => {
            if (med.currentStock <= med.minimumStock) {
                lowStockCount++;
            }
        });

        const formatCurrency = (val) => {
            return settings.currency + val.toLocaleString('en-IN', { maximumFractionDigits: 0 });
        };

        if (elements.dbRevenue) elements.dbRevenue.textContent = formatCurrency(totalRevenue);
        if (elements.dbProfit) elements.dbProfit.textContent = formatCurrency(totalProfit);
        if (elements.dbBills) elements.dbBills.textContent = totalBills.toLocaleString('en-IN');
        if (elements.dbLowStock) elements.dbLowStock.textContent = `${lowStockCount} item${lowStockCount !== 1 ? 's' : ''}`;
    }

    /**
     * Renders or updates Chart.js instance safely
     */
    function initChart() {
        const canvas = document.getElementById('revenueChart');
        if (!canvas) return;

        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return;

        const ctx = canvas.getContext('2d');
        const sales = store.sales;
        const today = new Date(namespace.TODAY_DATE || window.TODAY_DATE);
        
        const dailyTotals = [];
        const labels = [];
        
        for (let i = 6; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(today.getDate() - i);
            const dateStr = date.toISOString().split("T")[0];
            
            const dayTotal = sales.filter(s => s.date === dateStr).reduce((sum, s) => sum + s.total, 0);
            dailyTotals.push(dayTotal);
            
            const months = ["Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul"];
            // Adjust indices safely
            const monthIdx = date.getMonth();
            labels.push(`${date.getDate()} ${months[monthIdx] || 'Aug'}`);
        }

        // Clean up prior chart instances to prevent canvas hover glitches
        if (activeChart) {
            activeChart.destroy();
        }

        let gradient = ctx.createLinearGradient(0, 0, 0, 200);
        gradient.addColorStop(0, 'rgba(14, 165, 233, 0.2)');
        gradient.addColorStop(1, 'rgba(14, 165, 233, 0)');

        if (window.Chart) {
            activeChart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: labels,
                    datasets: [{
                        label: 'Revenue',
                        data: dailyTotals,
                        borderColor: '#0EA5E9',
                        backgroundColor: gradient,
                        borderWidth: 2,
                        fill: true,
                        tension: 0.4,
                        pointRadius: 3,
                        pointHoverRadius: 6
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            mode: 'index',
                            intersect: false,
                            backgroundColor: '#0F172A',
                            titleFont: { family: 'Geist', size: 12 },
                            bodyFont: { family: 'JetBrains Mono', size: 14 }
                        }
                    },
                    scales: {
                        y: {
                            display: true,
                            grid: { color: 'rgba(118, 119, 125, 0.1)' },
                            ticks: {
                                font: { family: 'Geist', size: 10 },
                                color: '#7c839b'
                            }
                        },
                        x: {
                            grid: { display: false, drawBorder: false },
                            ticks: {
                                font: { family: 'Geist', size: 10 },
                                color: '#7c839b'
                            }
                        }
                    }
                }
            });
        }
    }

    /**
     * Repaints AI Insights panel using dynamic rules
     */
    function updateInsights() {
        if (!elements.insightsList) return;

        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return;

        elements.insightsList.innerHTML = "";

        const medicines = store.medicines;
        const settings = store.settings;
        const sales = store.sales;
        const today = new Date(namespace.TODAY_DATE || window.TODAY_DATE);

        let lowStockCount = 0;
        let expiredCount = 0;
        let nearExpiryCount = 0;

        medicines.forEach(m => {
            if (m.currentStock <= m.minimumStock) lowStockCount++;
            
            const expDate = new Date(m.expiryDate);
            const diffTime = expDate - today;
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            
            if (diffDays <= 0) expiredCount++;
            else if (diffDays <= settings.expiryWarningDays) nearExpiryCount++;
        });

        const insights = [];

        if (lowStockCount > 0) {
            insights.push({
                icon: "warning",
                color: "text-[#F59E0B]",
                text: `${lowStockCount} medicines are currently below their minimum stock level. Reordering recommended.`
            });
        }

        if (expiredCount > 0 || nearExpiryCount > 0) {
            insights.push({
                icon: "event_busy",
                color: "text-error",
                text: `${expiredCount} expired items & ${nearExpiryCount} items approaching expiry. Mark damages in Expiry page.`
            });
        }

        const totalRevenue = sales.reduce((sum, s) => sum + s.total, 0);
        if (totalRevenue > 25000) {
            insights.push({
                icon: "trending_up",
                color: "text-tertiary-fixed-dim",
                text: `Monthly sales revenue is healthy at ${settings.currency}${totalRevenue.toLocaleString('en-IN')}. Margins are stable.`
            });
        } else {
            insights.push({
                icon: "trending_down",
                color: "text-error",
                text: `Sales throughput is low. Review pricing margins and top categories.`
            });
        }

        // Use DocumentFragment for performance optimization
        const fragment = document.createDocumentFragment();
        insights.forEach(ins => {
            const li = document.createElement("li");
            li.className = "flex items-start gap-3 bg-surface-tint/20 p-3 rounded-lg border border-outline/20 transition-all duration-300 hover:bg-surface-tint/30";
            li.innerHTML = `
                <span class="material-symbols-outlined ${ins.color} text-[18px] mt-0.5">${ins.icon}</span>
                <p class="text-body-sm font-body-sm text-primary-fixed-dim">${ins.text}</p>
            `;
            fragment.appendChild(li);
        });
        elements.insightsList.appendChild(fragment);
    }

    // Export public functions
    namespace.renderDashboard = renderDashboard;

    // Run initialization
    document.addEventListener("DOMContentLoaded", init);

})(window.PharmaLens.Dashboard = window.PharmaLens.Dashboard || {});
