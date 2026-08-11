/**
 * @fileoverview PharmaLens Point of Sale (POS) Billing Controller
 * Anchored to Today: 2026-08-09
 */

"use strict";

window.PharmaLens = window.PharmaLens || {};

(function(namespace) {
    let cart = [];
    let paymentMethod = "Cash";
    let billingSearchQuery = "";
    let simulatedBarcodeTimer = null;
    let prescriptionOcrTimers = [];
    let extractedPrescriptionItems = [];

    // Cache elements
    let elements = {
        grid: null,
        search: null,
        cartList: null,
        cartCount: null,
        cartSubtotal: null,
        invoiceModal: null,
        invoiceDetails: null,
        invoiceItems: null,
        invoicePaymentMode: null,
        invoiceTotal: null,
        
        // New interactive scanner nodes
        barcodeModal: null,
        barcodeStatus: null,
        barcodeFlash: null,
        presModal: null,
        presUploadZone: null,
        presOcrPanel: null,
        presProgressBar: null,
        presProgressPct: null,
        presLogs: null,
        presResultsPanel: null,
        presItemsList: null,
        btnImportPres: null,
        presFileInput: null
    };

    /**
     * Initializes components and binds listeners
     */
    function init() {
        cacheDOM();
        setupEventListeners();
        renderCatalog();
        renderCart();
    }

    /**
     * Caches all interactive billing page elements
     */
    function cacheDOM() {
        elements.grid = document.getElementById("catalogGrid");
        elements.search = document.getElementById("searchInput") || document.querySelector("input[placeholder*='Search medicines by name']");
        elements.cartList = document.getElementById("cartItemsList");
        elements.cartCount = document.getElementById("cartCount");
        elements.cartSubtotal = document.getElementById("cartSubtotal");
        elements.invoiceModal = document.getElementById("invoiceModal");
        elements.invoiceDetails = document.getElementById("invoiceDetails");
        elements.invoiceItems = document.getElementById("invoiceItems");
        elements.invoicePaymentMode = document.getElementById("invoicePaymentMode");
        elements.invoiceTotal = document.getElementById("invoiceTotal");

        // Cache Scanner modals
        elements.barcodeModal = document.getElementById("barcodeScannerModal");
        elements.barcodeStatus = document.getElementById("barcodeScannerStatus");
        elements.barcodeFlash = document.getElementById("barcodeSuccessFlash");
        elements.presModal = document.getElementById("prescriptionModal");
        elements.presUploadZone = document.getElementById("presUploadZone");
        elements.presOcrPanel = document.getElementById("presOcrPanel");
        elements.presProgressBar = document.getElementById("presProgressBar");
        elements.presProgressPct = document.getElementById("presProgressPct");
        elements.presLogs = document.getElementById("presLogs");
        elements.presResultsPanel = document.getElementById("presResultsPanel");
        elements.presItemsList = document.getElementById("presItemsList");
        elements.btnImportPres = document.getElementById("btnImportPrescription");
        elements.presFileInput = document.getElementById("presFileInput");
    }

    /**
     * Binds click controls and debounces catalog search
     */
    function setupEventListeners() {
        if (elements.search) {
            let debounceTimer = null;
            elements.search.addEventListener("input", (e) => {
                clearTimeout(debounceTimer);
                debounceTimer = setTimeout(() => {
                    billingSearchQuery = e.target.value.toLowerCase().trim();
                    renderCatalog();
                }, 200);
            });
        }
    }

    /**
     * Renders POS medicine grid using optimized fragments
     */
    function renderCatalog() {
        if (!elements.grid) return;

        elements.grid.innerHTML = "";

        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return;

        const filtered = store.medicines.filter(med => {
            return med.name.toLowerCase().includes(billingSearchQuery) || 
                   med.genericName.toLowerCase().includes(billingSearchQuery) ||
                   med.category.toLowerCase().includes(billingSearchQuery);
        });

        if (filtered.length === 0) {
            elements.grid.innerHTML = `
                <div class="col-span-full py-8 text-center text-on-surface-variant">
                    <span class="material-symbols-outlined text-outline text-3xl">sentiment_dissatisfied</span>
                    <p class="text-body-sm font-semibold mt-1">No matching medicines available.</p>
                </div>
            `;
            return;
        }

        const fragment = document.createDocumentFragment();

        filtered.forEach(med => {
            let stockDot = "bg-[#0D9488]";
            let stockText = `${med.currentStock} left`;
            let stockClass = "text-outline";
            const isOOS = med.currentStock === 0;

            if (isOOS) {
                stockDot = "bg-error";
                stockText = "Out of stock";
                stockClass = "text-error";
            } else if (med.currentStock <= med.minimumStock) {
                stockDot = "bg-[#F59E0B]";
                stockText = `${med.currentStock} low`;
                stockClass = "text-[#F59E0B]";
            }

            const card = document.createElement("div");
            card.className = `bg-surface-container-lowest border border-outline-variant rounded-xl p-3 flex flex-col relative group active:scale-[0.98] transition-all duration-150 cursor-pointer hover:border-secondary ${isOOS ? 'opacity-55 cursor-not-allowed' : ''}`;
            
            if (!isOOS) {
                card.addEventListener("click", () => addToCart(med.id));
            }
            
            card.innerHTML = `
                <div class="flex justify-between items-start mb-2">
                    <span class="text-label-caps font-label-caps bg-surface-container px-2 py-0.5 rounded-full text-on-surface-variant">${med.strength}</span>
                    <span class="material-symbols-outlined text-outline group-hover:text-secondary ${isOOS ? 'hidden' : ''}">add_circle</span>
                </div>
                <h3 class="text-body-sm font-semibold text-on-surface mb-1 truncate">${med.name}</h3>
                <p class="text-label-caps font-label-caps text-outline mb-3 truncate">${med.genericName}</p>
                <div class="mt-auto flex justify-between items-end">
                    <span class="text-data-mono font-bold text-on-surface">₹${med.sellingPrice.toFixed(2)}</span>
                    <div class="flex items-center gap-1">
                        <span class="w-2 h-2 rounded-full ${stockDot}"></span>
                        <span class="text-label-caps font-label-caps ${stockClass}">${stockText}</span>
                    </div>
                </div>
            `;
            fragment.appendChild(card);
        });

        elements.grid.appendChild(fragment);
    }

    /**
     * Appends an item to cart and triggers validations
     */
    function addToCart(medId, bypassToast = false) {
        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return;

        const med = store.medicines.find(m => m.id === medId);
        if (!med) return;

        const app = window.PharmaLens.App;
        const toast = app ? app.showToast : window.showToast;

        if (med.currentStock === 0) {
            if (toast) toast(`${med.name} is out of stock.`, "error");
            return;
        }

        const existing = cart.find(item => item.medicineId === medId);
        if (existing) {
            if (existing.quantity >= med.currentStock) {
                if (toast) toast(`Cannot exceed current stock limit (${med.currentStock} units).`, "error");
                return;
            }
            existing.quantity++;
        } else {
            cart.push({
                medicineId: medId,
                name: med.name,
                price: med.sellingPrice,
                quantity: 1,
                maxStock: med.currentStock
            });
        }

        if (!bypassToast && toast) {
            toast(`Added ${med.name} to cart.`, "success");
        }
        renderCart();
    }

    /**
     * Renders cart rows
     */
    function renderCart() {
        if (!elements.cartList) return;

        elements.cartList.innerHTML = "";

        let subtotal = 0;
        let totalItems = 0;

        if (cart.length === 0) {
            elements.cartList.innerHTML = `
                <div class="py-8 text-center text-on-surface-variant flex flex-col items-center justify-center">
                    <span class="material-symbols-outlined text-outline text-3xl mb-1">shopping_cart</span>
                    <span class="text-body-sm font-semibold">Your cart is currently empty.</span>
                </div>
            `;
            if (elements.cartCount) elements.cartCount.textContent = "0 Items";
            if (elements.cartSubtotal) elements.cartSubtotal.textContent = "₹0.00";
            return;
        }

        const fragment = document.createDocumentFragment();

        cart.forEach((item, index) => {
            const itemTotal = item.price * item.quantity;
            subtotal += itemTotal;
            totalItems += item.quantity;

            const row = document.createElement("div");
            row.className = "flex items-center justify-between gap-3 bg-surface-container p-2.5 rounded-lg transition-all";
            row.innerHTML = `
                <div class="flex-1 min-w-0">
                    <h4 class="text-body-sm font-semibold text-on-surface truncate">${item.name}</h4>
                    <span class="text-data-mono text-outline text-xs">₹${item.price.toFixed(2)} / unit</span>
                </div>
                <div class="flex items-center gap-2 bg-surface-container-lowest border border-outline-variant rounded-lg px-1">
                    <button class="p-1 text-on-surface hover:text-secondary transition-colors" onclick="PharmaLens.Billing.changeQty(${index}, -1)">
                        <span class="material-symbols-outlined text-[20px]">remove</span>
                    </button>
                    <span class="text-data-mono font-bold w-6 text-center">${item.quantity}</span>
                    <button class="p-1 text-on-surface hover:text-secondary transition-colors" onclick="PharmaLens.Billing.changeQty(${index}, 1)">
                        <span class="material-symbols-outlined text-[20px]">add</span>
                    </button>
                </div>
                <div class="w-20 text-right flex items-center justify-between">
                    <span class="text-data-mono font-bold text-on-surface pl-2">₹${itemTotal.toFixed(2)}</span>
                    <button class="text-error hover:opacity-80 ml-2 cursor-pointer" onclick="PharmaLens.Billing.removeFromCart(${index})">
                        <span class="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                </div>
            `;
            fragment.appendChild(row);
        });

        elements.cartList.appendChild(fragment);

        if (elements.cartCount) elements.cartCount.textContent = `${totalItems} Item${totalItems > 1 ? 's' : ''}`;
        if (elements.cartSubtotal) elements.cartSubtotal.textContent = `₹${subtotal.toFixed(2)}`;
    }

    /**
     * Changes cart item quantites
     */
    function changeQty(index, delta) {
        const item = cart[index];
        if (!item) return;

        const app = window.PharmaLens.App;
        const toast = app ? app.showToast : window.showToast;

        if (delta > 0) {
            if (item.quantity >= item.maxStock) {
                if (toast) toast(`Stock bound reached (${item.maxStock} units).`, "error");
                return;
            }
            item.quantity++;
        } else {
            item.quantity--;
            if (item.quantity <= 0) {
                cart.splice(index, 1);
            }
        }
        renderCart();
    }

    function removeFromCart(index) {
        cart.splice(index, 1);
        renderCart();
    }

    /**
     * Clear checkout details
     */
    function clearCart() {
        if (cart.length === 0) return;

        const app = window.PharmaLens.App;
        const confirmCall = app ? app.showConfirm : window.showConfirm;
        const toast = app ? app.showToast : window.showToast;

        if (typeof confirmCall === "function") {
            confirmCall(
                "Clear Checkout Cart",
                "Are you sure you want to empty the POS basket?",
                () => {
                    cart = [];
                    renderCart();
                    if (toast) toast("POS cart cleared.", "info");
                }
            );
        }
    }

    /**
     * Payment modes selector styles toggling
     */
    function selectPaymentMethod(method) {
        paymentMethod = method;
        
        const buttons = document.querySelectorAll(".payment-method");
        buttons.forEach(btn => {
            if (btn.textContent.includes(method)) {
                btn.className = "py-2 border border-secondary text-secondary rounded-lg text-body-sm font-semibold bg-secondary/5 hover:bg-secondary-container hover:text-on-secondary-container transition-colors flex items-center justify-center gap-1 payment-method active-pm cursor-pointer";
            } else {
                btn.className = "py-2 border border-outline-variant text-on-surface-variant rounded-lg text-body-sm hover:border-secondary hover:text-secondary transition-colors flex items-center justify-center gap-1 payment-method cursor-pointer";
            }
        });
    }

    /**
     * Commits transaction items to database and opens printable invoice previews
     */
    function generateBill() {
        const app = window.PharmaLens.App;
        const toast = app ? app.showToast : window.showToast;

        if (cart.length === 0) {
            if (toast) toast("Add medicines to generate bill.", "error");
            return;
        }

        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return;

        let subtotal = 0;
        cart.forEach(item => {
            subtotal += item.price * item.quantity;
        });

        const discount = 0;
        const sale = store.addSale(cart, subtotal, discount, paymentMethod);
        
        openInvoice(sale);

        cart = [];
        renderCart();
        renderCatalog();
        
        if (toast) toast("Bill generated successfully.", "success");
    }

    /**
     * Redraws static values in printable receipts popover modal
     */
    function openInvoice(sale) {
        if (!elements.invoiceModal || !sale) return;

        elements.invoiceModal.classList.remove("hidden");

        const numContainer = elements.invoiceDetails.querySelector(".font-data-mono.font-semibold");
        const dateContainer = elements.invoiceDetails.querySelector(".font-data-mono:not(.font-semibold)");
        
        if (numContainer) numContainer.textContent = `#${sale.id}`;
        if (dateContainer) dateContainer.textContent = `${sale.date} • ${sale.time}`;
        if (elements.invoicePaymentMode) elements.invoicePaymentMode.textContent = sale.paymentMethod;
        if (elements.invoiceTotal) elements.invoiceTotal.textContent = `₹${sale.total.toFixed(2)}`;

        if (elements.invoiceItems) {
            elements.invoiceItems.innerHTML = "";
            const fragment = document.createDocumentFragment();
            sale.items.forEach(item => {
                const itemRow = document.createElement("div");
                itemRow.className = "flex justify-between text-xs py-0.5";
                itemRow.innerHTML = `
                    <span class="text-on-surface-variant truncate max-w-[240px]">${item.name} x${item.quantity}</span>
                    <span class="font-data-mono text-primary font-medium">₹${item.total.toFixed(2)}</span>
                `;
                fragment.appendChild(itemRow);
            });
            elements.invoiceItems.appendChild(fragment);
        }
    }

    function closeInvoice() {
        if (elements.invoiceModal) {
            elements.invoiceModal.classList.add("hidden");
        }
    }

    // ==========================================
    // NEW BARCODE CAMERA SCANNER CONTROLLER
    // ==========================================

    function openBarcodeScanner() {
        if (elements.barcodeModal) {
            elements.barcodeModal.classList.remove("hidden");
        }
        if (elements.barcodeStatus) {
            elements.barcodeStatus.textContent = "Align barcode packaging under laser guide...";
        }
        if (elements.barcodeFlash) {
            elements.barcodeFlash.classList.add("opacity-0");
        }
    }

    function closeBarcodeScanner() {
        if (elements.barcodeModal) {
            elements.barcodeModal.classList.add("hidden");
        }
        clearTimeout(simulatedBarcodeTimer);
    }

    function triggerBarcodeSimulate() {
        if (!elements.barcodeStatus) return;

        elements.barcodeStatus.textContent = "Focusing camera viewfinder lenses...";
        
        simulatedBarcodeTimer = setTimeout(() => {
            elements.barcodeStatus.textContent = "Acquiring barcode border contrast...";
            
            simulatedBarcodeTimer = setTimeout(() => {
                elements.barcodeStatus.textContent = "Decoding EAN-13 signature details...";
                
                simulatedBarcodeTimer = setTimeout(() => {
                    // Match found: Let's pick Paracetamol (MED-2)
                    const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
                    const paracetamol = store ? store.medicines.find(m => m.id === "MED-2") : null;
                    const name = paracetamol ? paracetamol.name : "Paracetamol 500mg";
                    const medId = paracetamol ? paracetamol.id : "MED-2";

                    elements.barcodeStatus.innerHTML = `SKU resolved: <span class="text-emerald-400 font-bold">${name}</span>`;
                    
                    // Flash screen green
                    if (elements.barcodeFlash) {
                        elements.barcodeFlash.classList.remove("opacity-0");
                        elements.barcodeFlash.classList.add("opacity-100");
                    }

                    simulatedBarcodeTimer = setTimeout(() => {
                        addToCart(medId);
                        closeBarcodeScanner();
                        
                        const app = window.PharmaLens.App;
                        if (app) app.showToast(`Scanned & added ${name} to bill.`, "success");
                    }, 600);
                }, 1000);
            }, 800);
        }, 700);
    }


    // ==========================================
    // NEW PRESCRIPTION AI PROCESSING CONTROLLER
    // ==========================================

    function openPrescriptionScanner() {
        if (elements.presModal) {
            elements.presModal.classList.remove("hidden");
        }
        // Reset state
        if (elements.presUploadZone) elements.presUploadZone.classList.remove("hidden");
        if (elements.presOcrPanel) elements.presOcrPanel.classList.add("hidden");
        if (elements.presResultsPanel) elements.presResultsPanel.classList.add("hidden");
        if (elements.btnImportPres) {
            elements.btnImportPres.disabled = true;
            elements.btnImportPres.className = "py-2.5 px-6 bg-emerald-600/40 text-slate-400 rounded-lg font-semibold text-xs disabled:pointer-events-none cursor-not-allowed";
        }
        if (elements.presFileInput) elements.presFileInput.value = "";
        prescriptionOcrTimers.forEach(clearTimeout);
        prescriptionOcrTimers = [];
        extractedPrescriptionItems = [];
    }

    function closePrescriptionScanner() {
        if (elements.presModal) {
            elements.presModal.classList.add("hidden");
        }
        prescriptionOcrTimers.forEach(clearTimeout);
        prescriptionOcrTimers = [];
    }

    function handlePrescriptionUpload(event) {
        if (!event.target.files || !event.target.files[0]) return;

        // Hide upload panel & show active scanner
        if (elements.presUploadZone) elements.presUploadZone.classList.add("hidden");
        if (elements.presOcrPanel) {
            elements.presOcrPanel.classList.remove("hidden");
            elements.presProgressBar.style.width = "0%";
            elements.presProgressPct.textContent = "0%";
            elements.presLogs.innerHTML = "";
        }

        // Define simulated prescription parsing logs
        const logSequence = [
            "Initializing Clinical OCR Engine... OK",
            "Reading uploaded document bitmap grids...",
            "Running perspective line segmentation...",
            "Analyzing physician handwriting contours...",
            "Running NER drug extraction model...",
            "[NER] Identified match: 'Paracetamol 500mg' (Conf: 94%)",
            "[NER] Identified match: 'Cetirizine 10mg' (Conf: 88%)",
            "Validating catalog availability & current inventory stock...",
            "[STOCK] Paracetamol 500mg: 450 units available (MED-2)",
            "[STOCK] Cetirizine 10mg: 85 units available (MED-4)",
            "Formatting items for cart import... Done",
            "Prescription processed successfully."
        ];

        const totalSteps = logSequence.length;
        const totalDuration = 3800; // 3.8 seconds scanning time

        logSequence.forEach((logText, idx) => {
            const delay = (idx / totalSteps) * 3200;
            const timer = setTimeout(() => {
                // Write terminal log
                const logRow = document.createElement("div");
                logRow.className = "flex items-start gap-1 font-mono leading-relaxed";
                
                let colorClass = "text-emerald-400";
                let prefix = "•";

                if (logText.includes("OK") || logText.includes("successfully") || logText.includes("Done")) {
                    colorClass = "text-emerald-300 font-bold";
                    prefix = "[OK]";
                } else if (logText.includes("match:") || logText.includes("available")) {
                    colorClass = "text-yellow-300";
                    prefix = "[DAT]";
                } else {
                    colorClass = "text-slate-400";
                    prefix = "[RUN]";
                }

                logRow.innerHTML = `<span class="text-slate-600">${prefix}</span> <span class="${colorClass}">${logText}</span>`;
                if (elements.presLogs) {
                    elements.presLogs.appendChild(logRow);
                    elements.presLogs.scrollTop = elements.presLogs.scrollHeight;
                }

                // Progress Bar sync
                const progress = Math.min(Math.floor(((idx + 1) / totalSteps) * 100), 100);
                if (elements.presProgressBar) elements.presProgressBar.style.width = `${progress}%`;
                if (elements.presProgressPct) elements.presProgressPct.textContent = `${progress}%`;
            }, delay);
            prescriptionOcrTimers.push(timer);
        });

        // OCR Scan Done
        const finishTimer = setTimeout(() => {
            if (elements.presOcrPanel) elements.presOcrPanel.classList.add("hidden");
            if (elements.presResultsPanel) {
                elements.presResultsPanel.classList.remove("hidden");
                renderPrescriptionItemsList();
            }
            if (elements.btnImportPres) {
                elements.btnImportPres.disabled = false;
                elements.btnImportPres.className = "py-2.5 px-6 bg-emerald-600 text-white rounded-lg font-semibold text-xs hover:bg-emerald-700 transition-colors flex items-center justify-center gap-1 cursor-pointer";
            }
        }, totalDuration);
        prescriptionOcrTimers.push(finishTimer);
    }

    /**
     * Renders extracted prescription drugs table inside modal
     */
    function renderPrescriptionItemsList() {
        if (!elements.presItemsList) return;
        elements.presItemsList.innerHTML = "";

        // Extracting Paracetamol (MED-2) and Cetirizine (MED-4)
        extractedPrescriptionItems = [
            { id: "MED-2", name: "Paracetamol 500mg", quantity: 2, confidence: 94, isAvailable: true },
            { id: "MED-4", name: "Cetirizine 10mg", quantity: 1, confidence: 88, isAvailable: true }
        ];

        const fragment = document.createDocumentFragment();

        extractedPrescriptionItems.forEach(item => {
            const row = document.createElement("div");
            row.className = "flex items-center justify-between p-3 text-xs bg-slate-900/40 hover:bg-slate-900/60 transition-colors";
            
            row.innerHTML = `
                <div class="flex-1 min-w-0">
                    <h5 class="font-semibold text-slate-200 truncate">${item.name}</h5>
                    <div class="flex items-center gap-2 mt-0.5 text-slate-500 font-mono text-[10px]">
                        <span>QTY: <strong class="text-slate-300 font-bold">${item.quantity} strips</strong></span>
                        <span>•</span>
                        <span class="text-emerald-500/80 font-bold">${item.confidence}% Match Conf</span>
                    </div>
                </div>
                <div class="flex items-center gap-2">
                    <span class="text-[10px] font-mono uppercase bg-emerald-950 text-emerald-400 px-2 py-0.5 rounded border border-emerald-900">In Stock</span>
                </div>
            `;
            fragment.appendChild(row);
        });

        elements.presItemsList.appendChild(fragment);
    }

    /**
     * Imports the extracted items directly to POS checkout cart
     */
    function confirmPrescriptionImport() {
        if (extractedPrescriptionItems.length === 0) return;

        extractedPrescriptionItems.forEach(item => {
            for (let q = 0; q < item.quantity; q++) {
                addToCart(item.id, true); // Bypass individual alerts
            }
        });

        closePrescriptionScanner();

        const app = window.PharmaLens.App;
        if (app) app.showToast("Prescription items imported to bill successfully.", "success");
    }


    // Export public endpoints
    namespace.changeQty = changeQty;
    namespace.removeFromCart = removeFromCart;
    namespace.clearCart = clearCart;
    namespace.selectPaymentMethod = selectPaymentMethod;
    namespace.generateBill = generateBill;
    namespace.closeInvoice = closeInvoice;

    // Export scanner hooks
    namespace.openBarcodeScanner = openBarcodeScanner;
    namespace.closeBarcodeScanner = closeBarcodeScanner;
    namespace.triggerBarcodeSimulate = triggerBarcodeSimulate;
    namespace.openPrescriptionScanner = openPrescriptionScanner;
    namespace.closePrescriptionScanner = closePrescriptionScanner;
    namespace.handlePrescriptionUpload = handlePrescriptionUpload;
    namespace.confirmPrescriptionImport = confirmPrescriptionImport;

    // Run initialization
    document.addEventListener("DOMContentLoaded", init);

})(window.PharmaLens.Billing = window.PharmaLens.Billing || {});
