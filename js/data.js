/**
 * @fileoverview PharmaLens Central Mock Data Store and Persistence Layer
 * Anchored to Today: 2026-08-09
 */

"use strict";

window.PharmaLens = window.PharmaLens || {};

(function(namespace) {
    // Core Anchored Constant
    const TODAY_DATE = "2026-08-09";
    namespace.TODAY_DATE = TODAY_DATE;

    // Default configuration settings
    const DEFAULT_SETTINGS = {
        shopName: "PharmaLens Healthcare",
        currency: "₹",
        lowStockThreshold: 100,
        expiryWarningDays: 60,
        taxRate: 18
    };

    // Initial mock medicines catalog
    const DEFAULT_MEDICINES = [
        {
            id: "MED-1",
            name: "Amoxicillin 500mg",
            genericName: "Amoxicillin",
            strength: "500mg",
            category: "Antibiotics",
            manufacturer: "Alkem Laboratories",
            batchNumber: "BT-2023-89",
            manufacturingDate: "2024-05-10",
            expiryDate: "2026-12-12",
            purchasePrice: 10.00,
            mrp: 15.00,
            sellingPrice: 12.00,
            currentStock: 12,
            minimumStock: 100,
            supplier: "MedCorp Distributors"
        },
        {
            id: "MED-2",
            name: "Paracetamol 500mg",
            genericName: "Paracetamol",
            strength: "500mg",
            category: "Analgesics",
            manufacturer: "Cipla Ltd",
            batchNumber: "BT-2024-12",
            manufacturingDate: "2025-01-15",
            expiryDate: "2027-05-05",
            purchasePrice: 18.00,
            mrp: 28.00,
            sellingPrice: 25.00,
            currentStock: 450,
            minimumStock: 100,
            supplier: "Alpha Pharma Wholesalers"
        },
        {
            id: "MED-3",
            name: "Lisinopril 10mg",
            genericName: "Lisinopril",
            strength: "10mg",
            category: "Cardiovascular",
            manufacturer: "Lupin Ltd",
            batchNumber: "BT-2023-45",
            manufacturingDate: "2024-02-01",
            expiryDate: "2026-08-01", // Expired
            purchasePrice: 30.00,
            mrp: 45.00,
            sellingPrice: 40.00,
            currentStock: 0,
            minimumStock: 50,
            supplier: "Lifeline Distributors"
        },
        {
            id: "MED-4",
            name: "Cetirizine 10mg",
            genericName: "Cetirizine",
            strength: "10mg",
            category: "Antihistamines",
            manufacturer: "Zydus Cadila",
            batchNumber: "CT-889-X",
            manufacturingDate: "2024-09-01",
            expiryDate: "2026-09-02", // Expiring soon
            purchasePrice: 8.00,
            mrp: 15.00,
            sellingPrice: 12.00,
            currentStock: 85,
            minimumStock: 100,
            supplier: "Alpha Pharma Wholesalers"
        },
        {
            id: "MED-5",
            name: "Omeprazole 20mg",
            genericName: "Omeprazole",
            strength: "20mg",
            category: "Gastrointestinal",
            manufacturer: "Dr. Reddy's",
            batchNumber: "OM-992C",
            manufacturingDate: "2024-10-10",
            expiryDate: "2026-09-29",
            purchasePrice: 25.00,
            mrp: 38.00,
            sellingPrice: 35.00,
            currentStock: 85,
            minimumStock: 100,
            supplier: "MedCorp Distributors"
        },
        {
            id: "MED-6",
            name: "Influenza Vaccine",
            genericName: "Influenza Vaccine",
            strength: "0.5ml",
            category: "Vaccines",
            manufacturer: "Serum Institute",
            batchNumber: "VAC-992-A",
            manufacturingDate: "2025-04-10",
            expiryDate: "2026-10-15",
            purchasePrice: 110.00,
            mrp: 180.00,
            sellingPrice: 150.00,
            currentStock: 45,
            minimumStock: 50,
            supplier: "Serum Diagnostics Pvt Ltd"
        }
    ];

    const DEFAULT_ALERTS = [
        {
            id: "AL-1",
            type: "stock",
            title: "Paracetamol stock below min level.",
            description: "Current stock: 120 units. Minimum threshold: 500 units.",
            time: "10 mins ago",
            read: false,
            date: "2026-08-09"
        },
        {
            id: "AL-2",
            type: "expiry",
            title: "Amoxicillin 500mg batch CT-889-X is expiring soon.",
            description: "15 units expire on 2026-09-02 (within 30 days).",
            time: "2 hours ago",
            read: false,
            date: "2026-08-09"
        },
        {
            id: "AL-3",
            type: "sales",
            title: "Vitamin sales surged 24% yesterday.",
            description: "Spike detected in over-the-counter multivitamin categories.",
            time: "Yesterday",
            read: true,
            date: "2026-08-08"
        }
    ];

    /**
     * Generates simulated historic sales transactions
     * @returns {Array} Array of historical transactions
     */
    function populateHistoricSales() {
        const sales = [];
        const today = new Date(TODAY_DATE);
        
        for (let i = 1; i <= 25; i++) {
            const histDate = new Date(today);
            histDate.setDate(today.getDate() - i);
            const dateStr = histDate.toISOString().split('T')[0];
            
            const total = Math.floor(Math.random() * 8000) + 1500;
            const profit = Math.floor(total * 0.28);
            
            sales.unshift({
                id: `BILL-2026-000${120 - i}`,
                date: dateStr,
                time: "02:30 PM",
                items: [
                    { medicineId: "MED-2", name: "Paracetamol 500mg", quantity: Math.floor(total / 25), price: 25.00, total: total }
                ],
                subtotal: total,
                discount: 0.00,
                total: total,
                paymentMethod: i % 3 === 0 ? "UPI" : (i % 3 === 1 ? "Cash" : "Card"),
                profit: profit
            });
        }
        return sales;
    }

    /**
     * Enterprise Database Storage class
     */
    class PharmaDataStore {
        constructor() {
            this.settings = DEFAULT_SETTINGS;
            this.medicines = [];
            this.sales = [];
            this.alerts = [];
            this.load();
        }

        /**
         * Load data state from LocalStorage safely
         */
        load() {
            try {
                const localData = localStorage.getItem("pharmalens_data");
                if (localData) {
                    const parsed = JSON.parse(localData);
                    this.settings = parsed.settings || DEFAULT_SETTINGS;
                    this.medicines = parsed.medicines || DEFAULT_MEDICINES;
                    this.sales = parsed.sales || populateHistoricSales();
                    this.alerts = parsed.alerts || DEFAULT_ALERTS;
                } else {
                    this.settings = DEFAULT_SETTINGS;
                    this.medicines = DEFAULT_MEDICINES;
                    this.sales = populateHistoricSales();
                    this.alerts = DEFAULT_ALERTS;
                    this.save();
                }
            } catch (e) {
                console.error("PharmaLens: Data Load Error. Restoring defaults.", e);
                this.settings = DEFAULT_SETTINGS;
                this.medicines = DEFAULT_MEDICINES;
                this.sales = populateHistoricSales();
                this.alerts = DEFAULT_ALERTS;
            }
            
            this.generateDynamicAlerts(false); // Silent run on load
        }

        /**
         * Save state variables to LocalStorage and trigger event updates
         */
        save() {
            try {
                const dataToSave = {
                    settings: this.settings,
                    medicines: this.medicines,
                    sales: this.sales,
                    alerts: this.alerts
                };
                localStorage.setItem("pharmalens_data", JSON.stringify(dataToSave));
                
                // Dispatch central state update event (Pub/Sub)
                window.dispatchEvent(new CustomEvent("pharma:data-updated", {
                    detail: { timestamp: Date.now() }
                }));
            } catch (e) {
                console.error("PharmaLens: Save Storage Error", e);
            }
        }

        /**
         * Scan inventory limits and batch dates to dynamically issue warning flags
         * @param {boolean} triggerSave Whether to save status instantly
         */
        generateDynamicAlerts(triggerSave = true) {
            const today = new Date(TODAY_DATE);
            let updated = false;

            this.medicines.forEach(med => {
                // 1. Low stock alert
                const stockAlertId = `AL-STOCK-${med.id}`;
                const isLowStock = med.currentStock <= med.minimumStock;
                const existingStockAlertIndex = this.alerts.findIndex(a => a.id === stockAlertId);

                if (isLowStock && med.currentStock > 0 && existingStockAlertIndex === -1) {
                    this.alerts.unshift({
                        id: stockAlertId,
                        type: "stock",
                        title: `${med.name} stock below min level.`,
                        description: `Current stock: ${med.currentStock} units. Minimum threshold: ${med.minimumStock} units.`,
                        time: "Just now",
                        read: false,
                        date: TODAY_DATE
                    });
                    updated = true;
                } else if (!isLowStock && existingStockAlertIndex !== -1) {
                    this.alerts.splice(existingStockAlertIndex, 1);
                    updated = true;
                }

                // 2. Out of stock alert
                const oosAlertId = `AL-OOS-${med.id}`;
                const isOOS = med.currentStock === 0;
                const existingOOSAlertIndex = this.alerts.findIndex(a => a.id === oosAlertId);

                if (isOOS && existingOOSAlertIndex === -1) {
                    this.alerts.unshift({
                        id: oosAlertId,
                        type: "stock",
                        title: `${med.name} is out of stock!`,
                        description: `Stock level has hit 0 units. Immediate order recommended.`,
                        time: "Just now",
                        read: false,
                        date: TODAY_DATE
                    });
                    updated = true;
                } else if (!isOOS && existingOOSAlertIndex !== -1) {
                    this.alerts.splice(existingOOSAlertIndex, 1);
                    updated = true;
                }

                // 3. Expiry alerts
                const expDate = new Date(med.expiryDate);
                const diffTime = expDate - today;
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                
                const expAlertId = `AL-EXP-${med.id}`;
                const existingExpAlertIndex = this.alerts.findIndex(a => a.id === expAlertId);

                if (diffDays <= 0 && existingExpAlertIndex === -1) {
                    this.alerts.unshift({
                        id: expAlertId,
                        type: "expiry",
                        title: `${med.name} is expired!`,
                        description: `Batch #${med.batchNumber} expired on ${med.expiryDate}. Estimated loss: ₹${(med.currentStock * med.purchasePrice).toFixed(2)}.`,
                        time: "Just now",
                        read: false,
                        date: TODAY_DATE
                    });
                    updated = true;
                } else if (diffDays > 0 && diffDays <= this.settings.expiryWarningDays && existingExpAlertIndex === -1) {
                    this.alerts.unshift({
                        id: expAlertId,
                        type: "expiry",
                        title: `${med.name} expiring soon.`,
                        description: `Batch #${med.batchNumber} expires on ${med.expiryDate} (${diffDays} days left).`,
                        time: "Just now",
                        read: false,
                        date: TODAY_DATE
                    });
                    updated = true;
                }
            });

            if (updated && triggerSave) {
                this.save();
            }
        }

        /**
         * Add a new medicine record after field validation checks
         * @param {Object} med Medicine structure
         */
        addMedicine(med) {
            // Defensive input integrity verification
            if (!med || !med.name || typeof med.sellingPrice !== 'number' || med.sellingPrice < 0) {
                console.error("PharmaLens Validation Error: Invalid medicine payload.");
                return null;
            }

            const idNum = this.medicines.reduce((max, item) => {
                const num = parseInt(item.id.replace("MED-", ""));
                return num > max ? num : max;
            }, 0) + 1;
            
            const newMed = {
                id: `MED-${idNum}`,
                ...med
            };
            
            this.medicines.push(newMed);
            this.save();
            this.generateDynamicAlerts();
            return newMed;
        }

        /**
         * Update an existing catalog item details
         */
        updateMedicine(id, updatedFields) {
            const index = this.medicines.findIndex(m => m.id === id);
            if (index !== -1) {
                this.medicines[index] = { ...this.medicines[index], ...updatedFields };
                this.save();
                this.generateDynamicAlerts();
                return this.medicines[index];
            }
            return null;
        }

        /**
         * Delete item catalog reference
         */
        deleteMedicine(id) {
            const index = this.medicines.findIndex(m => m.id === id);
            if (index !== -1) {
                this.medicines.splice(index, 1);
                this.save();
                this.generateDynamicAlerts();
                return true;
            }
            return false;
        }

        /**
         * Log checkout sales transactions and auto-reduce stock quantities safely
         */
        addSale(saleItems, subtotal, discount, paymentMethod) {
            if (!saleItems || saleItems.length === 0) return null;

            const invoiceNum = this.sales.reduce((max, sale) => {
                const num = parseInt(sale.id.replace("BILL-2026-", ""));
                return num > max ? num : max;
            }, 125) + 1;

            const billId = `BILL-2026-${String(invoiceNum).padStart(5, '0')}`;
            
            let totalProfit = 0;
            const processedItems = saleItems.map(cartItem => {
                const med = this.medicines.find(m => m.id === cartItem.medicineId);
                if (med) {
                    // Deduct stock defensively
                    med.currentStock = Math.max(0, med.currentStock - cartItem.quantity);
                    const costPrice = med.purchasePrice * cartItem.quantity;
                    const sellingRev = cartItem.price * cartItem.quantity;
                    totalProfit += (sellingRev - costPrice);
                }
                return {
                    medicineId: cartItem.medicineId,
                    name: cartItem.name,
                    quantity: cartItem.quantity,
                    price: cartItem.price,
                    total: cartItem.price * cartItem.quantity
                };
            });

            totalProfit = Math.max(0, totalProfit - discount);

            const now = new Date();
            let hours = now.getHours();
            const ampm = hours >= 12 ? 'PM' : 'AM';
            hours = hours % 12;
            hours = hours ? hours : 12;
            const minutes = String(now.getMinutes()).padStart(2, '0');
            const timeStr = `${hours}:${minutes} ${ampm}`;

            const newSale = {
                id: billId,
                date: TODAY_DATE,
                time: timeStr,
                items: processedItems,
                subtotal: parseFloat(subtotal),
                discount: parseFloat(discount),
                total: parseFloat(subtotal - discount),
                paymentMethod: paymentMethod,
                profit: parseFloat(totalProfit.toFixed(2))
            };

            this.sales.push(newSale);
            this.save();
            this.generateDynamicAlerts();
            return newSale;
        }

        /**
         * Dismiss or mark individual alert notifications
         */
        markAlertRead(id) {
            const alert = this.alerts.find(a => a.id === id);
            if (alert) {
                alert.read = true;
                this.save();
                return true;
            }
            return false;
        }

        markAllAlertsRead() {
            this.alerts.forEach(a => a.read = true);
            this.save();
        }

        deleteAlert(id) {
            const index = this.alerts.findIndex(a => a.id === id);
            if (index !== -1) {
                this.alerts.splice(index, 1);
                this.save();
                return true;
            }
            return false;
        }

        updateSettings(newSettings) {
            this.settings = { ...this.settings, ...newSettings };
            this.save();
            this.generateDynamicAlerts();
        }
    }

    // Export instances safely to our namespace
    namespace.Store = new PharmaDataStore();
    
    // Maintain backwards compatibility global hooks
    window.pharmaStore = namespace.Store;
    window.TODAY_DATE = TODAY_DATE;

})(window.PharmaLens);
