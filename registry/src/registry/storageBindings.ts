import type { DatasetDefinition, IndexedDbKeyPath, RegistryModule, StorageBackend, StorageBinding } from './types';

/** Selected rows/fields use the enclosing store or JSON preference owner, never a second whole-store route. */
export function usesParentBackupSerializer(dataset: DatasetDefinition): boolean {
    return dataset.backup?.restore === 'custom' && dataset.storage.length > 0
        && (dataset.storage.every(binding => binding.selector && (binding.backend === 'indexeddb'
            || (binding.backend === 'local-storage' && ['field', 'fields', 'field-path'].includes(binding.selector.kind))))
            || (dataset.storage.every(binding => binding.backend === 'local-storage')
                && dataset.transfer.every(binding => binding.viaParent === true)))
        && dataset.transfer.length > 0
        && dataset.transfer.every(binding => (binding.scope ?? 'full-backup') === 'full-backup');
}

/** Audit view; incomplete modules may be inspected but cannot resolve runtime constants. */
export function flattenStorageBindings(registry: RegistryModule): readonly StorageBinding[] {
    return registry.datasets.flatMap(dataset => dataset.storage.map(binding => ({ ...binding, dataset: dataset.id })));
}

export function assertRuntimeAuthority(registry: RegistryModule): void {
    if (registry.completeness !== 'COMPLETE') {
        throw new Error(`Registry ${registry.domain} is ${registry.completeness}; runtime authority requires COMPLETE.`);
    }
}

export function getPersistenceDataset(registry: RegistryModule, datasetId: string) {
    const dataset = registry.datasets.find(candidate => candidate.id === datasetId);
    if (!dataset) throw new Error(`Unknown Registry dataset: ${datasetId}`);
    return dataset;
}

export function getStorageBindings(
    registry: RegistryModule,
    datasetId: string,
    backend?: StorageBackend,
): readonly StorageBinding[] {
    assertRuntimeAuthority(registry);
    return getPersistenceDataset(registry, datasetId).storage
        .filter(binding => backend === undefined || binding.backend === backend)
        .map(binding => ({ ...binding, dataset: datasetId }));
}

export function getStorageBinding(
    registry: RegistryModule,
    datasetId: string,
    backend?: StorageBackend,
): StorageBinding {
    const bindings = getStorageBindings(registry, datasetId, backend);
    if (bindings.length !== 1) {
        const backendLabel = backend === undefined ? 'any backend' : backend;
        throw new Error(
            `Expected exactly one storage binding for ${datasetId} (${backendLabel}), found ${bindings.length}.`,
        );
    }
    return bindings[0];
}

export function getStoragePhysical(
    registry: RegistryModule,
    datasetId: string,
    backend?: StorageBackend,
): string {
    return getStorageBinding(registry, datasetId, backend).physical;
}

export function getStorageNamespace(
    registry: RegistryModule,
    datasetId: string,
    backend?: StorageBackend,
): string {
    const binding = getStorageBinding(registry, datasetId, backend);
    if (binding.selector?.kind !== 'namespace') {
        throw new Error(`Storage binding for ${datasetId} does not declare a namespace selector.`);
    }
    return binding.selector.value;
}

/** Exact shared-store key; do not confuse the table address with a record key. */
export function getStorageRecordKey(registry: RegistryModule, datasetId: string, backend?: StorageBackend): string {
    const binding = getStorageBinding(registry, datasetId, backend);
    if (binding.selector?.kind !== 'record-key') {
        throw new Error(`Storage binding for ${datasetId} does not declare a record-key selector.`);
    }
    return binding.selector.value;
}

/** Every namespace a dataset declares on one backend, in declaration order. */
export function getStorageNamespaces(registry: RegistryModule, datasetId: string, backend: StorageBackend): string[] {
    return getStorageBindings(registry, datasetId, backend).map(binding => {
        if (binding.selector?.kind !== 'namespace') throw new Error(`Storage binding for ${datasetId} does not declare a namespace selector.`);
        return binding.selector.value;
    });
}

/** Whole stores/keys a domain owns on one backend (bindings without a selector). */
export function getOwnedStorage(registry: RegistryModule, backend: StorageBackend): string[] {
    assertRuntimeAuthority(registry);
    return [...new Set(registry.datasets.flatMap(dataset => dataset.storage)
        .filter(binding => binding.backend === backend && !binding.selector)
        .map(binding => binding.physical))];
}

/** Row-id prefix of a dataset stored inside a shared store. */
export function getStorageIdPrefix(registry: RegistryModule, datasetId: string, backend?: StorageBackend): string {
    const binding = getStorageBinding(registry, datasetId, backend);
    if (binding.selector?.kind !== 'id-prefix') {
        throw new Error(`Storage binding for ${datasetId} does not declare an id-prefix selector.`);
    }
    return binding.selector.value;
}

/** Exact record keys of a dataset stored inside a shared store. */
export function getStorageRecordKeys(registry: RegistryModule, datasetId: string, backend?: StorageBackend): readonly string[] {
    const binding = getStorageBinding(registry, datasetId, backend);
    if (binding.selector?.kind !== 'record-keys') {
        throw new Error(`Storage binding for ${datasetId} does not declare a record-keys selector.`);
    }
    return binding.selector.values;
}

/** Index name of a declared object store, resolved by the key path the caller queries. */
export function getObjectStoreIndex(registry: RegistryModule, physical: string, keyPath: IndexedDbKeyPath): string {
    assertRuntimeAuthority(registry);
    const schema = registry.objectStores?.find(candidate => candidate.physical === physical);
    if (!schema) throw new Error(`Registry ${registry.domain} does not declare object store ${physical}.`);
    const wanted = JSON.stringify(keyPath);
    const index = schema.indexes?.find(candidate => JSON.stringify(candidate.keyPath) === wanted);
    if (!index) throw new Error(`Object store ${physical} declares no index on ${wanted}.`);
    return index.name;
}
