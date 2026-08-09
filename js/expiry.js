/**
 * @fileoverview PharmaLens Expiry Management Controller
 * Anchored to Today: 2026-08-09
 */

"use strict";

window.PharmaLens = window.PharmaLens || {};

(function(namespace) {
    let currentExpiryFilter = "all";

    // Cache elements
    let elements = {
        expiredCount: null,
        exp30Count: null,
        exp60Count: null,
        expAllCount: null,
        grid: null
    };

    /**
     * Initializes elements and filters on load
     */
    function init() {
        cacheDOM();
        renderPage();

        // Reactive repaint on state update
        window.addEventListener("pharma:data-updated", renderPage);
    }

    /**
     * Cache page nodes
     */
    function cacheDOM() {
        elements.expiredCount = document.getElementById("expExpiredCount");
        elements.exp30Count = document.getElementById("exp30Count");
        elements.exp60Count = document.getElementById("exp60Count");
        elements.expAllCount = document.getElementById("expAllCount");
        elements.grid = document.getElementById("risksGrid");
    }

    function renderPage() {
        calculateExpirySummaries();
        renderExpiryCards();
    }

    /**
     * Counts expiring batches dynamically
     */
    function calculateExpirySummaries() {
        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return;

        const medicines = store.medicines;
        const today = new Date(window.PharmaLens.TODAY_DATE || window.TODAY_DATE);
        
        let expired = 0;
        let exp30 = 0;
        let exp60 = 0;
        let totalAll = 0;

        medicines.forEach(med => {
            const expDate = new Date(med.expiryDate);
            const diffTime = expDate - today;
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            
            if (diffDays <= 0) {
                expired++;
                totalAll++;
            } else if (diffDays <= 30) {
                exp30++;
                totalAll++;
            } else if (diffDays <= 60) {
                exp60++;
                totalAll++;
            } else if (diffDays <= 90) {
                totalAll++;
            }
        });

        if (elements.expiredCount) elements.expiredCount.textContent = expired;
        if (elements.exp30Count) elements.exp30Count.textContent = exp30;
        if (elements.exp60Count) elements.exp60Count.textContent = exp60;
        if (elements.expAllCount) elements.expAllCount.textContent = totalAll;
    }

    /**
     * Filters warning cards by urgency categories
     */
    function filterBento(type) {
        currentExpiryFilter = type;
        renderExpiryCards();
    }

    /**
     * Renders warning risk cards using DocumentFragment
     */
    function renderExpiryCards() {
        if (!elements.grid) return;

        elements.grid.innerHTML = "";

        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return;

        const medicines = store.medicines;
        const today = new Date(window.PharmaLens.TODAY_DATE || window.TODAY_DATE);

        const filtered = medicines.filter(med => {
            const expDate = new Date(med.expiryDate);
            const diffTime = expDate - today;
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            if (currentExpiryFilter === "expired") {
                return diffDays <= 0;
            } else if (currentExpiryFilter === "30d") {
                return diffDays > 0 && diffDays <= 30;
            } else if (currentExpiryFilter === "60d") {
                return diffDays > 30 && diffDays <= 60;
            } else {
                return diffDays <= 90;
            }
        });

        if (filtered.length === 0) {
            elements.grid.innerHTML = `
                <div class="col-span-full py-16 text-center text-on-surface-variant flex flex-col items-center justify-center bg-white rounded-xl border border-outline-variant">
                    <span class="material-symbols-outlined text-outline text-5xl mb-2">check_circle</span>
                    <h3 class="text-body-lg font-bold">No Expiry Risks Found</h3>
                    <p class="text-body-sm mt-1">Excellent! All inventory batch expiration profiles are healthy.</p>
                </div>
            `;
            return;
        }

        const fragment = document.createDocumentFragment();

        filtered.forEach(med => {
            const expDate = new Date(med.expiryDate);
            const diffTime = expDate - today;
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            
            const card = document.createElement("div");
            card.className = "bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm p-6 relative overflow-hidden flex flex-col justify-between transition-all duration-200 hover:shadow-md";

            let badgeHtml = "";
            let detailsHtml = "";
            let actionsHtml = "";

            if (diffDays <= 0) {
                card.className += " border-l-4 border-l-error";
                const daysAgo = Math.abs(diffDays);
                
                badgeHtml = `
                    <div class="bg-error text-on-error px-3 py-1 rounded-full flex flex-col items-center justify-center text-white">
                        <span class="text-label-caps font-label-caps font-bold text-[10px]">EXPIRED</span>
                        <span class="text-[9px] uppercase font-bold tracking-wider">${daysAgo === 0 ? 'Today' : `${daysAgo} Days Ago`}</span>
                    </div>
                `;
                
                const estimatedLoss = med.currentStock * med.purchasePrice;
                detailsHtml = `
                    <div class="mb-4">
                        <div class="flex justify-between text-body-sm mb-1">
                            <span class="text-on-surface-variant">Expired Units</span>
                            <span class="font-data-mono font-bold">${med.currentStock} Units</span>
                        </div>
                        <div class="w-full bg-surface-container h-1 rounded-full">
                            <div class="bg-error h-1 rounded-full w-full"></div>
                        </div>
                        <p class="text-body-sm text-error mt-2 font-semibold">Estimated Loss: ₹${estimatedLoss.toFixed(2)}</p>
                    </div>
                `;

                actionsHtml = `
                    <div class="flex gap-2 mt-auto">
                        <button class="flex-1 bg-[#0F172A] text-white py-2 rounded-lg text-body-sm font-semibold hover:bg-[#1e293b] transition-colors cursor-pointer" onclick="PharmaLens.Expiry.resolveExpiry('${med.id}', 'damage')">Mark Damaged</button>
                        <button class="flex-1 border border-outline-variant text-primary py-2 rounded-lg text-body-sm font-semibold hover:bg-surface-container transition-colors cursor-pointer" onclick="PharmaLens.Expiry.resolveExpiry('${med.id}', 'rtv')">Vendor RTV</button>
                    </div>
                `;
            } else {
                card.className += " border-l-4 border-l-[#F59E0B]";
                badgeHtml = `
                    <div class="bg-[#FEF3C7] text-[#D97706] px-3 py-1 rounded-full flex flex-col items-center justify-center border border-[#FDE68A]">
                        <span class="text-body-sm font-bold">${diffDays}</span>
                        <span class="text-[10px] uppercase font-bold tracking-wider">Days Left</span>
                    </div>
                `;

                detailsHtml = `
                    <div class="mb-4">
                        <div class="flex justify-between text-body-sm mb-1">
                            <span class="text-on-surface-variant">Impending Stock</span>
                            <span class="font-data-mono font-bold">${med.currentStock} Units</span>
                        </div>
                        <div class="w-full bg-surface-container h-1 rounded-full">
                            <div class="bg-[#F59E0B] h-1 rounded-full" style="width: ${Math.max(10, 100 - diffDays)}%"></div>
                        </div>
                        <p class="text-xs text-on-surface-variant mt-2">Valued at ₹${(med.currentStock * med.sellingPrice).toFixed(2)}</p>
                    </div>
                `;

                actionsHtml = `
                    <div class="flex gap-2 mt-auto">
                        <button class="flex-1 bg-secondary text-white py-2 rounded-lg text-body-sm font-semibold hover:bg-secondary/90 transition-colors cursor-pointer" onclick="PharmaLens.Expiry.resolveExpiry('${med.id}', 'discount')">Apply 20% Discount</button>
                        <button class="flex-1 border border-outline-variant text-primary py-2 rounded-lg text-body-sm font-semibold hover:bg-surface-container transition-colors cursor-pointer" onclick="PharmaLens.Expiry.resolveExpiry('${med.id}', 'alert')">Notify Staff</button>
                    </div>
                `;
            }

            card.innerHTML = `
                <div class="absolute top-0 right-0 w-16 h-16 bg-surface-container/20 rounded-bl-full flex items-start justify-end p-2 pointer-events-none">
                    <span class="material-symbols-outlined text-outline text-sm">priority_high</span>
                </div>
                <div class="flex justify-between items-start mb-4">
                    <div>
                        <h4 class="text-body-lg font-bold text-primary truncate max-w-[180px]">${med.name}</h4>
                        <p class="text-body-sm text-on-surface-variant">Batch: #${med.batchNumber}</p>
                    </div>
                    ${badgeHtml}
                </div>
                ${detailsHtml}
                ${actionsHtml}
            `;
            fragment.appendChild(card);
        });

        elements.grid.appendChild(fragment);
    }

    /**
     * Modifies stock variables in local storage states
     */
    function resolveExpiry(id, action) {
        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return;

        const med = store.medicines.find(m => m.id === id);
        if (!med) return;

        const app = window.PharmaLens.App;
        const confirmCall = app ? app.showConfirm : window.showConfirm;
        const toast = app ? app.showToast : window.showToast;

        if (action === "damage") {
            if (typeof confirmCall === "function") {
                confirmCall(
                    "Mark Batch as Damaged",
                    `Are you sure you want to write off ${med.name} batch #${med.batchNumber}? Stock level will be zeroed out.`,
                    () => {
                        store.updateMedicine(id, { currentStock: 0 });
                        if (toast) toast("Marked as damaged & written off.", "success");
                        renderPage();
                    }
                );
            }
        } else if (action === "rtv") {
            if (typeof confirmCall === "function") {
                confirmCall(
                    "Vendor Return to Vendor",
                    `Are you sure you want to return ${med.name} batch #${med.batchNumber} to supplier (${med.supplier})?`,
                    () => {
                        store.updateMedicine(id, { currentStock: 0 });
                        if (toast) toast("Logged Return to Vendor (RTV) request.", "success");
                        renderPage();
                    }
                );
            }
        } else if (action === "discount") {
            if (typeof confirmCall === "function") {
                confirmCall(
                    "Apply Promo Discount",
                    `Do you want to apply a 20% discount to expedite clearance of ${med.name}?`,
                    () => {
                        const discountedPrice = med.sellingPrice * 0.8;
                        store.updateMedicine(id, { sellingPrice: parseFloat(discountedPrice.toFixed(2)) });
                        if (toast) toast("Promo discount of 20% applied successfully.", "success");
                        renderPage();
                    }
                );
            }
        } else if (action === "alert") {
            if (toast) toast("Impending batch expiry notification broadcasted.", "success");
        }
    }

    // Export variables
    namespace.filterBento = filterBento;
    namespace.resolveExpiry = resolveExpiry;

    // Run initialization
    document.addEventListener("DOMContentLoaded", init);

})(window.PharmaLens.Expiry = window.PharmaLens.Expiry || {});
