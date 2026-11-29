import type { RegistryModule, StorageDeclaration, StorageSelector } from './types';

function storageSelectorKey(selector: StorageSelector | undefined): unknown {
    if (!selector) return null;
    if ('value' in selector) return [selector.kind, selector.value];
    return [selector.kind, [...selector.values].sort()];
}

function storageBindingKey(binding: StorageDeclaration): string {
    return JSON.stringify([binding.backend, binding.physical, storageSelectorKey(binding.selector)]);
}

/** Current contracts only, including object store shape. No I/O, database versions, store creation or migration history. */
export function defineRegistryModule<const Module extends RegistryModule>(module: Module): Module {
    if (!module.domain.trim()) throw new Error('Registry domain must be non-empty.');
    if (module.coverageNotes && (module.coverageNotes.length === 0 || module.coverageNotes.some(note => !note.trim()))) {
        throw new Error(`Registry coverageNotes must be omitted or list non-empty notes: ${module.domain}`);
    }
    if (module.completeness !== 'COMPLETE' && !module.coverageNotes) {
        throw new Error(`Incomplete registry module must say what it lacks in coverageNotes: ${module.domain}`);
    }
    if ('storage' in module || 'transfer' in module) {
        throw new Error('Registry bindings must be nested in datasets.');
    }
    const datasetIds = new Set<string>();
    const domainPrefix = `${module.domain}.`;
    for (const dataset of module.datasets) {
        if (!dataset.id.startsWith(domainPrefix) || dataset.id === domainPrefix) {
            throw new Error(`Registry dataset "${dataset.id}" must use the "${domainPrefix}" prefix.`);
        }
        if (datasetIds.has(dataset.id)) throw new Error(`Duplicate registry dataset: ${dataset.id}`);
        datasetIds.add(dataset.id);

        if (dataset.runtime) {
            if (!dataset.runtime.owner.trim() || dataset.runtime.states.length === 0
                || dataset.runtime.states.some(state => !state.trim()) || !dataset.runtime.lifecycle.trim()) {
                throw new Error(`Runtime dataset requires owner, states and lifecycle: ${dataset.id}`);
            }
            if (dataset.storage.length || dataset.transfer.length
                || !['cache', 'runtime'].includes(dataset.role) || dataset.backup?.policy === 'include') {
                throw new Error(`Non-persistent runtime dataset cannot declare storage or transfer: ${dataset.id}`);
            }
        }

        if (dataset.nativeOwner) {
            if (dataset.runtime || dataset.transfer.length || dataset.storage.length === 0
                || dataset.storage.some(binding => !['filesystem', 'native-preferences', 'native-sqlite'].includes(binding.backend))
                || !dataset.nativeOwner.sources.length || dataset.nativeOwner.sources.some(source => !source.trim())
                || !dataset.nativeOwner.adapter.trim() || !dataset.nativeOwner.operations.length
                || dataset.nativeOwner.operations.some(operation => !/^[A-Za-z_$][\w$]*\.[A-Za-z_$][\w$]*$/.test(operation))) {
                throw new Error(`Native owner requires native storage, source and actual adapter operations without transfer: ${dataset.id}`);
            }
        }

        const storageKeys = new Set<string>();
        for (const binding of dataset.storage) {
            if ('dataset' in binding) throw new Error('Nested storage binding must inherit its parent dataset.');
            if (!binding.physical.trim()) throw new Error(`Empty physical storage: ${dataset.id}`);
            const key = storageBindingKey(binding);
            if (storageKeys.has(key)) throw new Error(`Duplicate registry storage binding: ${dataset.id}`);
            storageKeys.add(key);
        }
        const transferKeys = new Set<string>();
        for (const binding of dataset.transfer) {
            if ('dataset' in binding) throw new Error('Nested transfer binding must inherit its parent dataset.');
            if (!binding.field.trim()) throw new Error(`Empty transfer field: ${dataset.id}`);
            if (binding.scope && !['full-backup', 'avatar-model-backup'].includes(binding.scope)) {
                throw new Error(`Unknown transfer scope: ${dataset.id}`);
            }
            const key = JSON.stringify([binding.scope ?? 'full-backup', binding.field, binding.direction, binding.compatibility]);
            if (transferKeys.has(key)) throw new Error(`Duplicate registry transfer binding: ${dataset.id}`);
            transferKeys.add(key);
        }
        if (module.completeness === 'COMPLETE' && !dataset.backup) {
            throw new Error(`COMPLETE dataset requires backup policy: ${dataset.id}`);
        }
        if (dataset.backup?.policy === 'include') {
            if (!dataset.transfer.some(binding => binding.direction === 'export-import' && binding.compatibility === 'current')) {
                throw new Error(`Included dataset requires current export/import transfer: ${dataset.id}`);
            }
            if (dataset.backup.restore === 'none') throw new Error(`Included dataset requires restore strategy: ${dataset.id}`);
            const ownsField = dataset.transfer.some(binding => binding.direction === 'export-import' && binding.compatibility === 'current' && !binding.viaParent);
            if (ownsField && !dataset.backup.label?.trim()) throw new Error(`Backup field owner requires a label: ${dataset.id}`);
        } else if (dataset.backup && (dataset.transfer.some(binding => binding.direction === 'export-import') || dataset.backup.restore !== 'none')) {
            throw new Error(`Non-portable dataset cannot participate in backup/restore: ${dataset.id}`);
        }
    }
    const declaredStores = new Set<string>();
    for (const schema of module.objectStores ?? []) {
        if (!schema.physical.trim() || schema.physical.includes('/')) throw new Error(`Object store schema must name an AetherOS_Data store: ${schema.physical}`);
        if (declaredStores.has(schema.physical)) throw new Error(`Duplicate object store schema: ${schema.physical}`);
        declaredStores.add(schema.physical);
        if (new Set(schema.indexes?.map(index => index.name)).size !== (schema.indexes?.length ?? 0)) {
            throw new Error(`Duplicate index name in object store schema: ${schema.physical}`);
        }
    }
    return module;
}
