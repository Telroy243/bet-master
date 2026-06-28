const DB_NAME = "BetBusinessDB";
const DB_VERSION = 1;

let dbInstance = null;

const initDB = () => {
    return new Promise((resolve, reject) => {
        if (dbInstance) {
            resolve(dbInstance);
            return;
        }

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
            const db = event.target.result;

            if (!db.objectStoreNames.contains('bankrolls')) {
                const bankrollsStore = db.createObjectStore('bankrolls', { keyPath: 'id', autoIncrement: true });
                bankrollsStore.createIndex('type', 'type', { unique: false });
            }

            if (!db.objectStoreNames.contains('paris')) {
                const parisStore = db.createObjectStore('paris', { keyPath: 'id', autoIncrement: true });
                parisStore.createIndex('bankrollId', 'bankrollId', { unique: false });
                parisStore.createIndex('statut', 'statut', { unique: false });
            }

            if (!db.objectStoreNames.contains('montantes_paliers')) {
                db.createObjectStore('montantes_paliers', { keyPath: 'bankrollId' });
            }
            
            if (!db.objectStoreNames.contains('settings')) {
                 db.createObjectStore('settings', { keyPath: 'key' });
            }
        };

        request.onsuccess = (event) => {
            dbInstance = event.target.result;
            resolve(dbInstance);
        };

        request.onerror = (event) => {
            reject("Erreur d'ouverture de la base de données: " + event.target.errorCode);
        };
    });
};

const getDB = async () => {
    if (!dbInstance) {
        await initDB();
    }
    return dbInstance;
};

const dbAPI = {
    // ---- BANKROLLS ----
    addBankroll: async (bankroll) => {
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction('bankrolls', 'readwrite');
            const store = tx.objectStore('bankrolls');
            bankroll.creeLe = new Date().toISOString();
            const request = store.add(bankroll);
            
            request.onsuccess = async (e) => {
                const newId = e.target.result;
                if (bankroll.type === 'montante') {
                    await dbAPI.initMontantePalier(newId);
                }
                resolve(newId);
            };
            request.onerror = () => reject(request.error);
        });
    },

    getBankrolls: async () => {
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction('bankrolls', 'readonly');
            const store = tx.objectStore('bankrolls');
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    getBankroll: async (id) => {
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction('bankrolls', 'readonly');
            const store = tx.objectStore('bankrolls');
            const request = store.get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    updateBankroll: async (bankroll) => {
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction('bankrolls', 'readwrite');
            const store = tx.objectStore('bankrolls');
            const request = store.put(bankroll);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    },

    deleteBankroll: async (id) => {
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(['bankrolls', 'paris', 'montantes_paliers'], 'readwrite');
            
            // Delete bankroll
            tx.objectStore('bankrolls').delete(id);
            
            // Delete associated paris
            const parisStore = tx.objectStore('paris');
            const index = parisStore.index('bankrollId');
            const req = index.getAllKeys(id);
            req.onsuccess = () => {
                req.result.forEach(key => parisStore.delete(key));
            };
            
            // Delete montante palier
            tx.objectStore('montantes_paliers').delete(id);

            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    },

    // ---- MONTANTES PALIER ----
    initMontantePalier: async (bankrollId) => {
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction('montantes_paliers', 'readwrite');
            const store = tx.objectStore('montantes_paliers');
            const data = { bankrollId: bankrollId, palierActuel: 1, pertesAccumulees: 0 };
            const request = store.add(data);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    },

    getMontantePalier: async (bankrollId) => {
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction('montantes_paliers', 'readonly');
            const store = tx.objectStore('montantes_paliers');
            const request = store.get(bankrollId);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    updateMontantePalier: async (palierData) => {
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction('montantes_paliers', 'readwrite');
            const store = tx.objectStore('montantes_paliers');
            const request = store.put(palierData);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    },

    // ---- PARIS ----
    addPari: async (pari) => {
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction('paris', 'readwrite');
            const store = tx.objectStore('paris');
            pari.date = new Date().toISOString();
            const request = store.add(pari);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    updatePari: async (pari) => {
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction('paris', 'readwrite');
            const store = tx.objectStore('paris');
            const request = store.put(pari);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    },

    getParisByBankroll: async (bankrollId) => {
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction('paris', 'readonly');
            const store = tx.objectStore('paris');
            const index = store.index('bankrollId');
            const request = index.getAll(bankrollId);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    getAllParis: async () => {
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction('paris', 'readonly');
            const store = tx.objectStore('paris');
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    // ---- SETTINGS ----
    getSetting: async (key, defaultValue = null) => {
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction('settings', 'readonly');
            const store = tx.objectStore('settings');
            const request = store.get(key);
            request.onsuccess = () => resolve(request.result ? request.result.value : defaultValue);
            request.onerror = () => reject(request.error);
        });
    },

    setSetting: async (key, value) => {
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction('settings', 'readwrite');
            const store = tx.objectStore('settings');
            const request = store.put({ key, value });
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    },

    resetDB: async () => {
        if(dbInstance) {
            dbInstance.close();
            dbInstance = null;
        }
        return new Promise((resolve, reject) => {
            const req = indexedDB.deleteDatabase(DB_NAME);
            req.onsuccess = () => resolve();
            req.onerror = () => reject();
        });
    },

    importFullBackup: async (backup) => {
        // 1. Reset existing DB
        if(dbInstance) {
            dbInstance.close();
            dbInstance = null;
        }
        await new Promise((resolve, reject) => {
            const req = indexedDB.deleteDatabase(DB_NAME);
            req.onsuccess = () => resolve();
            req.onerror = () => reject();
        });

        // 2. Re-init fresh DB
        await initDB();
        const db = await getDB();

        // 3. Insert bankrolls
        if (backup.bankrolls && backup.bankrolls.length > 0) {
            await new Promise((resolve, reject) => {
                const tx = db.transaction('bankrolls', 'readwrite');
                const store = tx.objectStore('bankrolls');
                backup.bankrolls.forEach(br => store.put(br));
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(tx.error);
            });
        }

        // 4. Insert paris
        if (backup.paris && backup.paris.length > 0) {
            await new Promise((resolve, reject) => {
                const tx = db.transaction('paris', 'readwrite');
                const store = tx.objectStore('paris');
                backup.paris.forEach(p => store.put(p));
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(tx.error);
            });
        }

        // 5. Insert montante paliers
        if (backup.montantes_paliers && backup.montantes_paliers.length > 0) {
            await new Promise((resolve, reject) => {
                const tx = db.transaction('montantes_paliers', 'readwrite');
                const store = tx.objectStore('montantes_paliers');
                backup.montantes_paliers.forEach(m => store.put(m));
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(tx.error);
            });
        }

        return true;
    }
};

window.dbAPI = dbAPI;
