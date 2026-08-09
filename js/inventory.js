/**
 * @fileoverview PharmaLens Inventory Page Controller
 * Anchored to Today: 2026-08-09
 */

"use strict";

window.PharmaLens = window.PharmaLens || {};

(function(namespace) {
    let currentInventoryFilter = "all";
    let searchInventoryQuery = "";

    // Cache elements
    let elements = {
        tbody: null,
        search: null,
        kpiTotalValue: null,
        kpiLowStock: null,
        kpiOutOfStock: null,
        kpiNearExpiry: null
    };

    /**
     * Initializes components and registers listeners
     */
    function init() {
        cacheDOM();
        setupEventListeners();
        renderPage();

        // Subscribe reactively to data state updates
        window.addEventListener("pharma:data-updated", renderPage);
    }

    /**
     * Cache page elements
     */
    function cacheDOM() {
        elements.tbody = document.getElementById("inventoryTableBody");
        elements.search = document.getElementById("searchInput");
        elements.kpiTotalValue = document.getElementById("kpiTotalValue");
        elements.kpiLowStock = document.getElementById("kpiLowStock");
        elements.kpiOutOfStock = document.getElementById("kpiOutOfStock");
        elements.kpiNearExpiry = document.getElementById("kpiNearExpiry");
    }

    /**
     * Sets up input listeners with debounce logic
     */
    function setupEventListeners() {
        if (elements.search) {
            let debounceTimer = null;
            elements.search.addEventListener("input", (e) => {
                clearTimeout(debounceTimer);
                debounceTimer = setTimeout(() => {
                    searchInventoryQuery = e.target.value.toLowerCase().trim();
                    renderInventoryTable();
                }, 200);
            });
        }
    }

    function renderPage() {
        calculateKPIs();
        renderInventoryTable();
    }

    /**
     * Calculate inventory summaries
     */
    function calculateKPIs() {
        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return;

        const medicines = store.medicines;
        const settings = store.settings;
        const today = new Date(window.PharmaLens.TODAY_DATE || window.TODAY_DATE);
        
        let totalValue = 0;
        let lowStock = 0;
        let outOfStock = 0;
        let nearExpiry = 0;

        medicines.forEach(med => {
            totalValue += (med.purchasePrice * med.currentStock);
            
            if (med.currentStock === 0) {
                outOfStock++;
            } else if (med.currentStock <= med.minimumStock) {
                lowStock++;
            }

            const expDate = new Date(med.expiryDate);
            const diffTime = expDate - today;
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            
            if (diffDays > 0 && diffDays <= settings.expiryWarningDays) {
                nearExpiry++;
            }
        });

        const formatCurrency = (val) => {
            return settings.currency + val.toLocaleString('en-IN', { maximumFractionDigits: 2 });
        };

        if (elements.kpiTotalValue) elements.kpiTotalValue.textContent = formatCurrency(totalValue);
        if (elements.kpiLowStock) elements.kpiLowStock.textContent = lowStock;
        if (elements.kpiOutOfStock) elements.kpiOutOfStock.textContent = outOfStock;
        if (elements.kpiNearExpiry) elements.kpiNearExpiry.textContent = nearExpiry;
    }

    /**
     * Filter active category anchors
     */
    function filterStock(type) {
        currentInventoryFilter = type;
        
        const buttons = document.querySelectorAll("#filterBtnGroup .filter-btn");
        buttons.forEach(btn => {
            const text = btn.textContent.toLowerCase();
            if (text.includes(type) || (type === "all" && text.includes("all"))) {
                btn.className = "px-4 py-1.5 rounded-full text-label-caps font-label-caps bg-[#0F172A] text-white border border-[#0F172A] transition-colors filter-btn";
            } else {
                btn.className = "px-4 py-1.5 rounded-full text-label-caps font-label-caps bg-surface border border-outline-variant text-on-surface hover:bg-surface-container transition-colors filter-btn";
            }
        });

        renderInventoryTable();
    }

    /**
     * Renders inventory rows using DocumentFragment
     */
    function renderInventoryTable() {
        if (!elements.tbody) return;

        elements.tbody.innerHTML = "";

        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return;

        const medicines = store.medicines;
        const settings = store.settings;
        const today = new Date(window.PharmaLens.TODAY_DATE || window.TODAY_DATE);

        const filtered = medicines.filter(med => {
            const matchesSearch = med.name.toLowerCase().includes(searchInventoryQuery) ||
                                  med.genericName.toLowerCase().includes(searchInventoryQuery) ||
                                  med.batchNumber.toLowerCase().includes(searchInventoryQuery);

            let matchesTab = true;
            if (currentInventoryFilter === "low") {
                matchesTab = med.currentStock > 0 && med.currentStock <= med.minimumStock;
            } else if (currentInventoryFilter === "out") {
                matchesTab = med.currentStock === 0;
            } else if (currentInventoryFilter === "expiry") {
                const expDate = new Date(med.expiryDate);
                const diffTime = expDate - today;
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                matchesTab = diffDays > 0 && diffDays <= settings.expiryWarningDays;
            }

            return matchesSearch && matchesTab;
        });

        if (filtered.length === 0) {
            elements.tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="px-6 py-12 text-center text-on-surface-variant">
                        <span class="material-symbols-outlined text-outline text-3xl mb-1">inventory</span>
                        <p class="text-body-sm font-semibold">No inventory items match the criteria.</p>
                    </td>
                </tr>
            `;
            return;
        }

        const fragment = document.createDocumentFragment();

        filtered.forEach(med => {
            let statusText = "Sufficient";
            let statusClass = "bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]";
            let dotColor = "bg-[#059669]";
            let progressColor = "bg-[#0D9488]";
            let rowClass = "hover:bg-surface-container-lowest transition-all group border-b border-outline-variant/30";

            if (med.currentStock === 0) {
                statusText = "Out of Stock";
                statusClass = "bg-error-container text-on-error-container border-error/20";
                dotColor = "bg-error";
                progressColor = "bg-error";
                rowClass += " bg-error-container/5";
            } else if (med.currentStock <= med.minimumStock) {
                statusText = "Low Stock";
                statusClass = "bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]";
                dotColor = "bg-[#D97706]";
                progressColor = "bg-[#F59E0B]";
            }

            const expDate = new Date(med.expiryDate);
            const diffTime = expDate - today;
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            if (diffDays <= 0) {
                statusText = "Expired";
                statusClass = "bg-error-container text-on-error-container border-error/20";
                dotColor = "bg-error";
                progressColor = "bg-error";
            }

            const progressPercent = Math.min(100, Math.round((med.currentStock / Math.max(1, med.minimumStock)) * 100));

            const tr = document.createElement("tr");
            tr.className = rowClass;
            tr.innerHTML = `
                <td class="px-6 py-4">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded bg-surface-container flex items-center justify-center text-primary">
                            <span class="material-symbols-outlined text-lg">medication_liquid</span>
                        </div>
                        <div>
                            <div class="text-body-sm font-semibold text-primary">${med.name}</div>
                            <div class="text-label-caps font-label-caps text-on-surface-variant mt-0.5">${med.category}</div>
                        </div>
                    </div>
                </td>
                <td class="px-6 py-4 text-data-mono text-on-surface-variant">${med.batchNumber}</td>
                <td class="px-6 py-4">
                    <div class="flex flex-col gap-1.5 w-24">
                        <span class="text-data-mono text-primary font-medium">${med.currentStock} / ${med.minimumStock}</span>
                        <div class="w-full bg-outline-variant h-1 rounded-full overflow-hidden">
                            <div class="${progressColor} h-full rounded-full" style="width: ${progressPercent}%"></div>
                        </div>
                    </div>
                </td>
                <td class="px-6 py-4">
                    <span class="inline-flex items-center px-2 py-1 rounded-md text-xs font-semibold ${statusClass}">
                        <span class="w-1.5 h-1.5 rounded-full ${dotColor} mr-1.5"></span>
                        ${statusText}
                    </span>
                </td>
                <td class="px-6 py-4 text-body-sm text-on-surface-variant">${formatExpiryDate(med.expiryDate)}</td>
                <td class="px-6 py-4 text-right">
                    <button class="text-secondary hover:text-primary transition-colors text-body-sm font-semibold cursor-pointer" onclick="PharmaLens.Inventory.reorderStock('${med.id}', '${med.name}')">Reorder</button>
                </td>
            `;
            fragment.appendChild(tr);
        });

        elements.tbody.appendChild(fragment);
    }

    function formatExpiryDate(dateStr) {
        const d = new Date(dateStr);
        const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        return `${d.getDate()} ${months[d.getMonth()] || 'Jan'} ${d.getFullYear()}`;
    }

    /**
     * Fires reorder confirm modal checks
     */
    function reorderStock(id, name) {
        const app = window.PharmaLens.App;
        const confirmCall = app ? app.showConfirm : window.showConfirm;
        const toast = app ? app.showToast : window.showToast;

        if (typeof confirmCall === "function") {
            confirmCall(
                "Create Reorder Request",
                `Do you want to submit a stock replenishment reorder request for ${name}?`,
                () => {
                    if (toast) toast("Reorder request created.", "success");
                }
            );
        }
    }

    function simulateExport() {
        const app = window.PharmaLens.App;
        const toast = app ? app.showToast : window.showToast;
        if (toast) toast("Inventory list exported to Excel.", "success");
    }

    // Export endpoints
    namespace.filterStock = filterStock;
    namespace.reorderStock = reorderStock;
    namespace.simulateExport = simulateExport;

    // Run initialization
    document.addEventListener("DOMContentLoaded", init);

})(window.PharmaLens.Inventory = window.PharmaLens.Inventory || {});
