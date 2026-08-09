/**
 * @fileoverview PharmaLens Sales Tracker Controller
 * Anchored to Today: 2026-08-09
 */

"use strict";

window.PharmaLens = window.PharmaLens || {};

(function(namespace) {
    let salesSearchQuery = "";
    let salesPaymentFilter = "all";

    // Cache elements
    let elements = {
        tbody: null,
        search: null,
        payFilter: null,
        kpiRevenue: null,
        kpiProfit: null,
        kpiTotalBills: null,
        kpiAverageBill: null,
        chartArea: null,
        xAxis: null
    };

    /**
     * Initializes components and binds listeners
     */
    function init() {
        cacheDOM();
        setupEventListeners();
        renderPage();

        // Handle URL parameters search direct highlights
        const params = new URLSearchParams(window.location.search);
        const searchVal = params.get("search");
        if (searchVal) {
            if (elements.search) {
                elements.search.value = searchVal;
                salesSearchQuery = searchVal.toLowerCase();
            }
        }

        // Subscribe reactively to data state updates
        window.addEventListener("pharma:data-updated", renderPage);
    }

    /**
     * Cache elements
     */
    function cacheDOM() {
        elements.tbody = document.getElementById("salesTableBody");
        elements.search = document.getElementById("salesSearchInput");
        elements.payFilter = document.getElementById("salesPaymentFilter");
        elements.kpiRevenue = document.getElementById("kpiRevenue");
        elements.kpiProfit = document.getElementById("kpiProfit");
        elements.kpiTotalBills = document.getElementById("kpiTotalBills");
        elements.kpiAverageBill = document.getElementById("kpiAverageBill");
        elements.chartArea = document.querySelector(".lg\\:col-span-8 .flex-1.min-h-\\[250px\\]");
        elements.xAxis = document.querySelector(".lg\\:col-span-8 .flex.justify-between.items-center.pl-8.pt-3");
    }

    /**
     * Binds filters and debounces search input
     */
    function setupEventListeners() {
        if (elements.search) {
            let debounceTimer = null;
            elements.search.addEventListener("input", (e) => {
                clearTimeout(debounceTimer);
                debounceTimer = setTimeout(() => {
                    salesSearchQuery = e.target.value.toLowerCase().trim();
                    renderTransactionsTable();
                }, 200);
            });
        }

        if (elements.payFilter) {
            elements.payFilter.addEventListener("change", (e) => {
                salesPaymentFilter = e.target.value;
                renderTransactionsTable();
            });
        }
    }

    function renderPage() {
        calculateSalesKPIs();
        renderTransactionsTable();
        renderSalesTrend();
    }

    /**
     * Recalculates sales earnings summaries
     */
    function calculateSalesKPIs() {
        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return;

        const sales = store.sales;
        const settings = store.settings;
        const todayDate = window.PharmaLens.TODAY_DATE || window.TODAY_DATE;

        const todaySales = sales.filter(s => s.date === todayDate);

        let revenueToday = 0;
        let profitToday = 0;
        const billsToday = todaySales.length;

        todaySales.forEach(s => {
            revenueToday += s.total;
            profitToday += s.profit;
        });

        const avgBillToday = billsToday > 0 ? (revenueToday / billsToday) : 0;

        const formatCurrency = (val) => {
            return settings.currency + val.toLocaleString('en-IN', { maximumFractionDigits: 2 });
        };

        if (elements.kpiRevenue) elements.kpiRevenue.textContent = formatCurrency(revenueToday);
        if (elements.kpiProfit) elements.kpiProfit.textContent = formatCurrency(profitToday);
        if (elements.kpiTotalBills) elements.kpiTotalBills.textContent = billsToday;
        if (elements.kpiAverageBill) elements.kpiAverageBill.textContent = formatCurrency(avgBillToday);
    }

    /**
     * Renders searchable transaction row items
     */
    function renderTransactionsTable() {
        if (!elements.tbody) return;

        elements.tbody.innerHTML = "";

        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return;

        const sales = store.sales;
        const todayDate = window.PharmaLens.TODAY_DATE || window.TODAY_DATE;
        const sortedSales = [...sales].reverse();

        const filtered = sortedSales.filter(sale => {
            const matchesSearch = sale.id.toLowerCase().includes(salesSearchQuery);
            const matchesPayment = salesPaymentFilter === "all" || sale.paymentMethod === salesPaymentFilter;
            return matchesSearch && matchesPayment;
        });

        if (filtered.length === 0) {
            elements.tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="p-6 text-center text-on-surface-variant">
                        <span class="material-symbols-outlined text-outline text-2xl">receipt_log</span>
                        <p class="text-xs font-semibold mt-1">No transactions found matching criteria.</p>
                    </td>
                </tr>
            `;
            return;
        }

        const fragment = document.createDocumentFragment();

        filtered.slice(0, 10).forEach(sale => {
            const tr = document.createElement("tr");
            tr.className = "hover:bg-surface-container-low/30 transition-all duration-150 cursor-pointer border-b border-outline-variant/30";
            tr.addEventListener("click", () => showTransactionModal(sale.id));
            tr.innerHTML = `
                <td class="p-3 font-data-mono font-semibold text-primary">#${sale.id}</td>
                <td class="p-3 text-on-surface-variant">${sale.date === todayDate ? sale.time : sale.date}</td>
                <td class="p-3"><span class="px-2 py-0.5 bg-surface-container rounded text-xs font-semibold">${sale.paymentMethod}</span></td>
                <td class="p-3 font-data-mono text-right font-bold">₹${sale.total.toFixed(2)}</td>
                <td class="p-3 font-data-mono text-right text-on-tertiary-container">₹${sale.profit.toFixed(2)}</td>
            `;
            fragment.appendChild(tr);
        });

        elements.tbody.appendChild(fragment);
    }

    /**
     * Shows detailed invoice overlay info
     */
    function showTransactionModal(saleId) {
        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return;

        const sale = store.sales.find(s => s.id === saleId);
        if (!sale) return;

        const backdrop = document.createElement("div");
        backdrop.className = "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 transition-opacity duration-200";
        backdrop.addEventListener("click", (e) => {
            if (e.target === backdrop) backdrop.remove();
        });
        
        let itemsRows = "";
        sale.items.forEach(item => {
            itemsRows += `
                <div class="flex justify-between text-body-sm text-primary py-1 border-b border-outline-variant/20">
                    <span>${item.name} x${item.quantity}</span>
                    <span class="font-data-mono font-medium">₹${item.total.toFixed(2)}</span>
                </div>
            `;
        });

        backdrop.innerHTML = `
            <div class="bg-white rounded-2xl w-full max-w-md p-6 flex flex-col gap-4 shadow-xl border border-outline-variant transform scale-95 transition-transform duration-200">
                <div class="flex justify-between items-center pb-2 border-b border-outline-variant">
                    <h3 class="text-body-lg font-bold text-primary">Transaction Detail: #${sale.id}</h3>
                    <button class="p-1 hover:bg-surface-container rounded-md" onclick="this.closest('.fixed').remove()">
                        <span class="material-symbols-outlined">close</span>
                    </button>
                </div>
                
                <div class="space-y-3 font-body-sm">
                    <div class="flex justify-between">
                        <span class="text-on-surface-variant">Transaction Time:</span>
                        <span class="font-semibold text-primary">${sale.date} • ${sale.time}</span>
                    </div>
                    <div class="flex justify-between">
                        <span class="text-on-surface-variant">Payment Mode:</span>
                        <span class="font-semibold text-secondary">${sale.paymentMethod}</span>
                    </div>
                    
                    <div class="py-2">
                        <p class="text-xs font-label-caps text-on-surface-variant mb-2">Sold Items</p>
                        <div class="max-h-40 overflow-y-auto space-y-1">
                            ${itemsRows}
                        </div>
                    </div>

                    <div class="flex justify-between pt-2 border-t border-outline-variant">
                        <span class="text-on-surface-variant font-medium">Subtotal:</span>
                        <span class="font-data-mono">₹${sale.subtotal.toFixed(2)}</span>
                    </div>
                    <div class="flex justify-between">
                        <span class="text-on-surface-variant font-medium">Discount Applied:</span>
                        <span class="font-data-mono text-error">-₹${sale.discount.toFixed(2)}</span>
                    </div>
                    <hr class="border-outline-variant"/>
                    <div class="flex justify-between text-body-lg font-bold text-primary">
                        <span>Total Amount:</span>
                        <span class="text-secondary font-data-mono">₹${sale.total.toFixed(2)}</span>
                    </div>
                    <div class="flex justify-between text-xs text-[#0D9488]">
                        <span>Net Margin Profit:</span>
                        <span class="font-data-mono">₹${sale.profit.toFixed(2)}</span>
                    </div>
                </div>

                <div class="flex justify-end gap-3 pt-2">
                    <button class="px-4 py-2 border border-outline-variant text-[#0F172A] rounded-lg font-semibold text-body-sm hover:bg-surface-container-low" onclick="this.closest('.fixed').remove()">Close</button>
                </div>
            </div>
        `;
        document.body.appendChild(backdrop);
        setTimeout(() => {
            backdrop.querySelector(".bg-white").classList.remove("scale-95");
        }, 50);
    }

    /**
     * Redraws custom daily trend sales bars dynamically
     */
    function renderSalesTrend() {
        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store || !elements.chartArea) return;

        const sales = store.sales;
        const today = new Date(window.PharmaLens.TODAY_DATE || window.TODAY_DATE);
        
        const dailyTotals = [];
        const labels = [];
        
        for (let i = 6; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(today.getDate() - i);
            const dateStr = date.toISOString().split("T")[0];
            
            const dayTotal = sales.filter(s => s.date === dateStr).reduce((sum, s) => sum + s.total, 0);
            dailyTotals.push(dayTotal);
            
            const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
            labels.push(`${date.getDate()} ${months[date.getMonth()] || 'Aug'}`);
        }

        const maxVal = Math.max(1000, ...dailyTotals);
        
        const yAxis = elements.chartArea.querySelector(".absolute.left-0.top-0");
        if (yAxis) {
            yAxis.innerHTML = `
                <span>${(maxVal).toFixed(0)}</span>
                <span>${(maxVal / 2).toFixed(0)}</span>
                <span>0</span>
            `;
        }

        const barsContainer = elements.chartArea.querySelector(".w-full.flex.justify-between.items-end");
        if (barsContainer) {
            barsContainer.innerHTML = "";
            const fragment = document.createDocumentFragment();
            dailyTotals.forEach((total, idx) => {
                const pct = Math.max(5, (total / maxVal) * 100);
                const isToday = idx === 6;
                
                const bar = document.createElement("div");
                bar.className = `w-full ${isToday ? 'bg-[#006591]' : 'bg-[#89ceff]/40 hover:bg-[#89ceff]'} rounded-t-sm transition-all duration-150 cursor-pointer relative group`;
                bar.style.height = `${pct}%`;
                bar.innerHTML = `
                    <div class="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-20">₹${total.toFixed(0)}</div>
                `;
                fragment.appendChild(bar);
            });
            barsContainer.appendChild(fragment);
        }

        if (elements.xAxis) {
            elements.xAxis.innerHTML = "";
            const fragment = document.createDocumentFragment();
            labels.forEach((label, idx) => {
                const isToday = idx === 6;
                const span = document.createElement("span");
                span.className = isToday ? "font-bold text-primary text-xs" : "text-xs text-on-surface-variant";
                span.textContent = isToday ? "Today" : label;
                fragment.appendChild(span);
            });
            elements.xAxis.appendChild(fragment);
        }
    }

    // Export endpoints
    namespace.showTransactionModal = showTransactionModal;

    // Run initialization
    document.addEventListener("DOMContentLoaded", init);

})(window.PharmaLens.Sales = window.PharmaLens.Sales || {});
