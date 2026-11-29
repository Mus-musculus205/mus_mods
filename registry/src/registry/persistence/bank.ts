import { defineRegistryModule } from '../defineRegistryModule';

export const BANK_REGISTRY = defineRegistryModule({
    domain: "bank", completeness: "COMPLETE",
    objectStores: [
        { physical: "bank_transactions", keyPath: "id"  },
        { physical: "bank_data", keyPath: "id"  },
    ],
    datasets: [
        {
            id: "bank.bank-transactions", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "bank_transactions" }],
            transfer: [{ field: "bankTransactions", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "银行流水" },
        },
        {
            id: "bank.bank-data", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "bank_data", selector: { kind: "record-key", value: "main_state" } }],
            transfer: [{ field: "bankState", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "银行状态" },
        },
        {
            id: "bank.dollhouse", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "bank_data", selector: { kind: "record-key", value: "dollhouse_state" } }],
            transfer: [{ field: "bankDollhouse", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "bankDollhouse" },
        },
    ],
});
