/**
 * @fileoverview PharmaLens Medicines Page Catalog Controller
 * Anchored to Today: 2026-08-09
 */

"use strict";

window.PharmaLens = window.PharmaLens || {};

(function(namespace) {
    let currentFilters = {
        search: "",
        category: "all",
        status: "all"
    };

    let elements = {
        grid: null,
        search: null,
        catFilter: null,
        statusFilter: null
    };

    let activeMenu = null;

    /**
     * Initializes elements and filters
     */
    function init() {
        cacheDOM();
        setupEventListeners();
        populateCategoryFilter();
        
        // Handle search query parameters
        const params = new URLSearchParams(window.location.search);
        const searchQuery = params.get("search");
        if (searchQuery) {
            if (elements.search) {
                elements.search.value = searchQuery;
                currentFilters.search = searchQuery.toLowerCase();
            }
        }
        
        renderMedicines();
    }

    /**
     * Cache critical DOM elements
     */
    function cacheDOM() {
        elements.grid = document.getElementById("medicineGrid");
        elements.search = document.getElementById("medicineSearch");
        elements.catFilter = document.getElementById("categoryFilter");
        elements.statusFilter = document.getElementById("statusFilter");
    }

    /**
     * Set up page event listeners (with debouncing for search input)
     */
    function setupEventListeners() {
        if (elements.search) {
            // Debounce keyboard entries (200ms) to prevent keydown stutter
            let debounceTimer = null;
            elements.search.addEventListener("input", (e) => {
                clearTimeout(debounceTimer);
                debounceTimer = setTimeout(() => {
                    currentFilters.search = e.target.value.toLowerCase().trim();
                    renderMedicines();
                }, 200);
            });
        }

        if (elements.catFilter) {
            elements.catFilter.addEventListener("change", (e) => {
                currentFilters.category = e.target.value;
                renderMedicines();
            });
        }

        if (elements.statusFilter) {
            elements.statusFilter.addEventListener("change", (e) => {
                currentFilters.status = e.target.value;
                renderMedicines();
            });
        }
    }

    /**
     * Populates category drop filter with actual categories from storage database
     */
    function populateCategoryFilter() {
        if (!elements.catFilter) return;

        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return;

        const categories = [...new Set(store.medicines.map(m => m.category))];
        
        elements.catFilter.innerHTML = `<option value="all">All Categories</option>`;
        
        const fragment = document.createDocumentFragment();
        categories.forEach(cat => {
            const option = document.createElement("option");
            option.value = cat;
            option.textContent = cat;
            fragment.appendChild(option);
        });
        elements.catFilter.appendChild(fragment);
    }

    /**
     * Renders filtered medicine list using DocumentFragment to optimize page reflows
     */
    function renderMedicines() {
        if (!elements.grid) return;

        elements.grid.innerHTML = "";

        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return;

        const today = new Date(window.PharmaLens.TODAY_DATE || window.TODAY_DATE);
        const filtered = store.medicines.filter(med => {
            const matchesSearch = med.name.toLowerCase().includes(currentFilters.search) || 
                                  med.genericName.toLowerCase().includes(currentFilters.search) || 
                                  med.manufacturer.toLowerCase().includes(currentFilters.search);
            
            const matchesCategory = currentFilters.category === "all" || med.category === currentFilters.category;
            
            let matchesStatus = true;
            if (currentFilters.status === "low") {
                matchesStatus = med.currentStock > 0 && med.currentStock <= med.minimumStock;
            } else if (currentFilters.status === "out") {
                matchesStatus = med.currentStock === 0;
            } else if (currentFilters.status === "expired") {
                const expDate = new Date(med.expiryDate);
                matchesStatus = expDate <= today;
            } else if (currentFilters.status === "healthy") {
                matchesStatus = med.currentStock > med.minimumStock;
            }

            return matchesSearch && matchesCategory && matchesStatus;
        });

        if (filtered.length === 0) {
            elements.grid.innerHTML = `
                <div class="col-span-full py-16 text-center text-on-surface-variant flex flex-col items-center justify-center">
                    <span class="material-symbols-outlined text-outline text-5xl mb-3">medication_liquid</span>
                    <h3 class="text-body-lg font-bold">No Medicines Found</h3>
                    <p class="text-body-sm mt-1">Try adjusting filters or add new medicines to catalog.</p>
                </div>
            `;
            return;
        }

        const fragment = document.createDocumentFragment();

        filtered.forEach(med => {
            let statusText = "Healthy Stock";
            let statusColor = "text-[#0D9488] bg-[#0D9488]";
            let cardBorder = "";
            
            if (med.currentStock === 0) {
                statusText = "Out of Stock";
                statusColor = "text-error bg-error";
                cardBorder = "border-l-4 border-l-error bg-error-container/5";
            } else if (med.currentStock <= med.minimumStock) {
                statusText = "Low Stock";
                statusColor = "text-[#F59E0B] bg-[#F59E0B]";
                cardBorder = "border-l-4 border-l-[#F59E0B]";
            }

            const expDate = new Date(med.expiryDate);
            if (expDate <= today) {
                statusText = "Expired";
                statusColor = "text-error bg-error";
                cardBorder = "border-l-4 border-l-error bg-error-container/5";
            }

            const card = document.createElement("div");
            card.className = `bg-surface border border-outline-variant rounded-xl p-5 hover:shadow-md transition-all duration-200 group flex flex-col ${cardBorder}`;
            card.innerHTML = `
                <div class="flex justify-between items-start mb-4">
                    <div>
                        <h3 class="text-body-lg font-bold text-primary truncate max-w-[200px]">${med.name}</h3>
                        <p class="text-label-caps font-label-caps text-on-surface-variant">${med.category}</p>
                    </div>
                    <div class="relative">
                        <button class="text-on-surface-variant hover:text-primary transition-colors p-1 rounded-full hover:bg-surface-container" onclick="PharmaLens.Medicines.toggleMenu(event, '${med.id}')">
                            <span class="material-symbols-outlined">more_vert</span>
                        </button>
                        <div id="menu-${med.id}" class="hidden absolute right-0 mt-1 w-32 bg-white border border-outline-variant rounded-lg shadow-lg z-20 overflow-hidden">
                            <button class="w-full text-left px-3 py-2 text-xs font-semibold hover:bg-surface-container text-primary flex items-center gap-1.5" onclick="PharmaLens.Medicines.editMedicine('${med.id}')">
                                <span class="material-symbols-outlined text-[16px]">edit</span> Edit
                            </button>
                            <button class="w-full text-left px-3 py-2 text-xs font-semibold hover:bg-error-container/20 text-error flex items-center gap-1.5 border-t border-outline-variant/30" onclick="PharmaLens.Medicines.deleteMedicine('${med.id}')">
                                <span class="material-symbols-outlined text-[16px]">delete</span> Delete
                            </button>
                        </div>
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-y-4 gap-x-2 text-body-sm mb-4 flex-1">
                    <div>
                        <span class="text-on-surface-variant block text-[11px] uppercase tracking-wider mb-1">Selling Price</span>
                        <span class="font-data-mono font-semibold">₹${med.sellingPrice.toFixed(2)}</span>
                    </div>
                    <div>
                        <span class="text-on-surface-variant block text-[11px] uppercase tracking-wider mb-1">Expiry Date</span>
                        <span class="font-data-mono">${formatExpiry(med.expiryDate)}</span>
                    </div>
                </div>
                <div class="pt-4 border-t border-outline-variant flex items-center justify-between">
                    <div class="flex items-center gap-2">
                        <div class="w-2 h-2 rounded-full ${statusColor.split(' ')[1]}"></div>
                        <span class="text-label-caps font-label-caps ${statusColor.split(' ')[0]}">${statusText} (${med.currentStock})</span>
                    </div>
                    <button class="text-secondary text-label-caps font-label-caps hover:underline cursor-pointer" onclick="PharmaLens.Medicines.viewDetails('${med.id}')">View Details</button>
                </div>
            `;
            fragment.appendChild(card);
        });

        elements.grid.appendChild(fragment);
    }

    function formatExpiry(dateStr) {
        const d = new Date(dateStr);
        const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        return `${months[d.getMonth()] || 'Jan'} ${d.getFullYear()}`;
    }

    /**
     * Toggles the inline actions menu dropdown
     */
    function toggleMenu(e, id) {
        e.stopPropagation();
        const menu = document.getElementById(`menu-${id}`);
        if (!menu) return;

        if (activeMenu && activeMenu !== menu) {
            activeMenu.classList.add("hidden");
        }
        menu.classList.toggle("hidden");
        activeMenu = menu.classList.contains("hidden") ? null : menu;

        const closeListener = () => {
            if (menu) menu.classList.add("hidden");
            document.removeEventListener("click", closeListener);
        };
        document.addEventListener("click", closeListener);
    }

    /**
     * Displays medicine detail overview in modal
     */
    function viewDetails(id) {
        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return;

        const med = store.medicines.find(m => m.id === id);
        if (!med) return;

        const modal = document.createElement("div");
        modal.className = "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 transition-opacity duration-200";
        modal.innerHTML = `
            <div class="bg-white rounded-2xl w-full max-w-lg p-6 flex flex-col gap-4 shadow-xl border border-outline-variant transform scale-95 transition-transform duration-200">
                <div class="flex justify-between items-center pb-2 border-b border-outline-variant">
                    <div>
                        <h3 class="text-headline-md font-bold text-primary">${med.name}</h3>
                        <p class="text-xs text-on-surface-variant mt-0.5">ID: ${med.id} • Category: ${med.category}</p>
                    </div>
                    <button class="p-1 hover:bg-surface-container rounded-md" onclick="this.closest('.fixed').remove()">
                        <span class="material-symbols-outlined">close</span>
                    </button>
                </div>
                
                <div class="grid grid-cols-2 gap-4 text-body-sm py-2">
                    <div>
                        <p class="text-xs text-on-surface-variant font-semibold">Generic Name</p>
                        <p class="text-primary font-medium">${med.genericName || 'N/A'}</p>
                    </div>
                    <div>
                        <p class="text-xs text-on-surface-variant font-semibold">Strength</p>
                        <p class="text-primary font-medium">${med.strength || 'N/A'}</p>
                    </div>
                    <div>
                        <p class="text-xs text-on-surface-variant font-semibold">Manufacturer</p>
                        <p class="text-primary font-medium">${med.manufacturer || 'N/A'}</p>
                    </div>
                    <div>
                        <p class="text-xs text-on-surface-variant font-semibold">Supplier</p>
                        <p class="text-primary font-medium">${med.supplier || 'N/A'}</p>
                    </div>
                    <div>
                        <p class="text-xs text-on-surface-variant font-semibold">Batch Number</p>
                        <p class="text-primary font-data-mono font-medium">${med.batchNumber || 'N/A'}</p>
                    </div>
                    <div>
                        <p class="text-xs text-on-surface-variant font-semibold">Current Stock</p>
                        <p class="text-primary font-medium">${med.currentStock} Units (Min Threshold: ${med.minimumStock})</p>
                    </div>
                    <div>
                        <p class="text-xs text-on-surface-variant font-semibold">Purchase Price</p>
                        <p class="text-primary font-data-mono font-medium">₹${med.purchasePrice.toFixed(2)}</p>
                    </div>
                    <div>
                        <p class="text-xs text-on-surface-variant font-semibold">Selling Price</p>
                        <p class="text-primary font-data-mono font-medium">₹${med.sellingPrice.toFixed(2)}</p>
                    </div>
                    <div>
                        <p class="text-xs text-on-surface-variant font-semibold">Mfg Date</p>
                        <p class="text-primary font-medium">${med.manufacturingDate || 'N/A'}</p>
                    </div>
                    <div>
                        <p class="text-xs text-on-surface-variant font-semibold">Expiry Date</p>
                        <p class="text-primary font-medium">${med.expiryDate || 'N/A'}</p>
                    </div>
                </div>

                <div class="flex justify-end gap-3 pt-2 border-t border-outline-variant">
                    <button class="px-4 py-2 border border-outline-variant text-[#0F172A] rounded-lg text-body-sm font-semibold hover:bg-surface-container transition-colors" onclick="this.closest('.fixed').remove()">Close</button>
                    <button class="px-4 py-2 bg-secondary text-white rounded-lg text-body-sm font-semibold hover:bg-secondary/90 transition-all" onclick="PharmaLens.Medicines.editFromViewModal(this, '${med.id}')">Edit Medicine</button>
                </div>
            </div>
        `;
        document.body.appendChild(backdropHack(modal));
        setTimeout(() => {
            modal.classList.remove("opacity-0");
            modal.querySelector(".bg-white").classList.remove("scale-95");
        }, 50);
    }

    function editFromViewModal(btn, id) {
        btn.closest('.fixed').remove();
        editMedicine(id);
    }

    /**
     * Launches the edit details form modal
     */
    function editMedicine(id) {
        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return;

        const med = store.medicines.find(m => m.id === id);
        if (!med) return;

        const modal = document.createElement("div");
        modal.className = "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto";
        modal.innerHTML = `
            <div class="bg-white rounded-2xl w-full max-w-lg p-6 flex flex-col gap-4 shadow-xl border border-outline-variant my-8">
                <div class="flex justify-between items-center pb-2 border-b border-outline-variant">
                    <h3 class="text-body-lg font-bold text-primary">Edit Medicine: ${med.name}</h3>
                    <button class="p-1 hover:bg-surface-container rounded-md" onclick="this.closest('.fixed').remove()">
                        <span class="material-symbols-outlined">close</span>
                    </button>
                </div>
                
                <form id="editMedForm" class="space-y-4" onsubmit="PharmaLens.Medicines.saveEdit(event, '${med.id}')">
                    <div class="grid grid-cols-2 gap-4 text-body-sm">
                        <div class="col-span-2">
                            <label class="block font-semibold mb-1">Medicine Name *</label>
                            <input class="w-full rounded-lg border border-outline-variant p-2 focus:border-secondary focus:outline-none" type="text" name="name" value="${med.name}" required/>
                        </div>
                        <div>
                            <label class="block font-semibold mb-1">Generic Name *</label>
                            <input class="w-full rounded-lg border border-outline-variant p-2 focus:border-secondary focus:outline-none" type="text" name="genericName" value="${med.genericName}" required/>
                        </div>
                        <div>
                            <label class="block font-semibold mb-1">Strength *</label>
                            <input class="w-full rounded-lg border border-outline-variant p-2 focus:border-secondary focus:outline-none" type="text" name="strength" value="${med.strength}" required/>
                        </div>
                        <div>
                            <label class="block font-semibold mb-1">Category *</label>
                            <input class="w-full rounded-lg border border-outline-variant p-2 focus:border-secondary focus:outline-none" type="text" name="category" value="${med.category}" required/>
                        </div>
                        <div>
                            <label class="block font-semibold mb-1">Manufacturer *</label>
                            <input class="w-full rounded-lg border border-outline-variant p-2 focus:border-secondary focus:outline-none" type="text" name="manufacturer" value="${med.manufacturer}" required/>
                        </div>
                        <div>
                            <label class="block font-semibold mb-1">Batch Number *</label>
                            <input class="w-full rounded-lg border border-outline-variant p-2 focus:border-secondary focus:outline-none" type="text" name="batchNumber" value="${med.batchNumber}" required/>
                        </div>
                        <div>
                            <label class="block font-semibold mb-1">Current Stock *</label>
                            <input class="w-full rounded-lg border border-outline-variant p-2 focus:border-secondary focus:outline-none" type="number" name="currentStock" value="${med.currentStock}" min="0" required/>
                        </div>
                        <div>
                            <label class="block font-semibold mb-1">Selling Price (₹) *</label>
                            <input class="w-full rounded-lg border border-outline-variant p-2 focus:border-secondary focus:outline-none" type="number" step="0.01" name="sellingPrice" value="${med.sellingPrice}" min="0" required/>
                        </div>
                        <div>
                            <label class="block font-semibold mb-1">Expiry Date *</label>
                            <input class="w-full rounded-lg border border-outline-variant p-2 focus:border-secondary focus:outline-none" type="date" name="expiryDate" value="${med.expiryDate}" required/>
                        </div>
                    </div>

                    <div class="flex justify-end gap-3 pt-4 border-t border-outline-variant">
                        <button type="button" class="px-4 py-2 border border-outline-variant text-[#0F172A] rounded-lg text-body-sm font-semibold hover:bg-surface-container" onclick="this.closest('.fixed').remove()">Cancel</button>
                        <button type="submit" class="px-4 py-2 bg-secondary text-white rounded-lg text-body-sm font-semibold hover:bg-secondary/90 transition-all">Save Changes</button>
                    </div>
                </form>
            </div>
        `;
        document.body.appendChild(backdropHack(modal));
    }

    /**
     * Commits edits back to storage and redrafts page catalog grid
     */
    function saveEdit(e, id) {
        e.preventDefault();
        const form = e.target;
        const formData = new FormData(form);
        
        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return;

        const updated = {
            name: formData.get("name"),
            genericName: formData.get("genericName"),
            strength: formData.get("strength"),
            category: formData.get("category"),
            manufacturer: formData.get("manufacturer"),
            batchNumber: formData.get("batchNumber"),
            currentStock: parseInt(formData.get("currentStock")),
            sellingPrice: parseFloat(formData.get("sellingPrice")),
            expiryDate: formData.get("expiryDate")
        };

        store.updateMedicine(id, updated);
        form.closest('.fixed').remove();

        const app = window.PharmaLens.App;
        if (app) app.showToast("Medicine updated successfully.");
        else if (typeof showToast === "function") showToast("Medicine updated successfully.");

        renderMedicines();
    }

    /**
     * Performs standard write-off verification checks
     */
    function deleteMedicine(id) {
        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return;

        const med = store.medicines.find(m => m.id === id);
        if (!med) return;

        const app = window.PharmaLens.App;
        const confirmCall = app ? app.showConfirm : window.showConfirm;

        if (typeof confirmCall === "function") {
            confirmCall(
                "Delete Medicine",
                `Are you sure you want to delete ${med.name}? This will remove it from inventory catalog records.`,
                () => {
                    store.deleteMedicine(id);
                    if (app) app.showToast("Medicine deleted successfully.");
                    else if (typeof showToast === "function") showToast("Medicine deleted successfully.");
                    renderMedicines();
                }
            );
        }
    }

    function backdropHack(modal) {
        modal.addEventListener("click", (e) => {
            if (e.target === modal) modal.remove();
        });
        return modal;
    }

    // Export public hooks
    namespace.toggleMenu = toggleMenu;
    namespace.viewDetails = viewDetails;
    namespace.editFromViewModal = editFromViewModal;
    namespace.editMedicine = editMedicine;
    namespace.saveEdit = saveEdit;
    namespace.deleteMedicine = deleteMedicine;

    // Run initialization
    document.addEventListener("DOMContentLoaded", init);

})(window.PharmaLens.Medicines = window.PharmaLens.Medicines || {});
