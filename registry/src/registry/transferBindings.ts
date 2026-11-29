import { PERSISTENCE_REGISTRIES } from './registryCatalog';
import { assertRuntimeAuthority, getPersistenceDataset } from './storageBindings';
import type { RegistryModule, TransferBinding } from './types';

/** Pure flattened audit view; identity is derived from the enclosing dataset. */
export function getTransferBindings(registry: RegistryModule, datasetId?: string): readonly TransferBinding[] {
    const datasets = datasetId === undefined ? registry.datasets : [getPersistenceDataset(registry, datasetId)];
    return datasets.flatMap(dataset => dataset.transfer.map(binding => ({ ...binding, dataset: dataset.id })));
}

type TransferField<R extends RegistryModule, Id extends string> =
    Extract<R['datasets'][number], { id: Id }> extends { transfer: readonly (infer T)[] }
        ? T extends { field: infer Field extends string } ? Field : never : never;

export function getTransferField<const R extends RegistryModule, Id extends R['datasets'][number]['id']>(
    registry: R, datasetId: Id,
): TransferField<R, Id> {
    assertRuntimeAuthority(registry);
    const bindings = getTransferBindings(registry, datasetId)
        .filter(binding => binding.direction === 'export-import' && binding.compatibility === 'current');
    if (bindings.length !== 1) {
        throw new Error(`Expected exactly one current export/import binding for ${datasetId}, found ${bindings.length}.`);
    }
    return bindings[0].field as TransferField<R, Id>;
}

/** FullBackupData only; independent model ZIPs keep their existing custom serializer. */
export function getBackupIncludedDatasets(registries: readonly RegistryModule[] = PERSISTENCE_REGISTRIES) {
    return registries.filter(registry => registry.completeness === 'COMPLETE').flatMap(registry => (
        registry.datasets.filter(dataset => dataset.backup?.policy === 'include'
            && dataset.transfer.some(binding => (binding.scope ?? 'full-backup') === 'full-backup'
                && binding.direction === 'export-import' && binding.compatibility === 'current'))
            .map(dataset => ({ registry, dataset }))
    ));
}

/** Whole-store routing only. Shared stores and custom serializers stay with their domain owner. */
export function getBackupIndexedDbBindings(registries: readonly RegistryModule[] = PERSISTENCE_REGISTRIES) {
    return getBackupIncludedDatasets(registries).flatMap(({ registry, dataset }) => (
        dataset.storage.filter(binding => binding.backend === 'indexeddb' && !binding.selector && !binding.physical.includes('/'))
            .map(binding => ({
                dataset: dataset.id,
                storeName: binding.physical,
                backupField: getTransferField(registry, dataset.id),
                restoreStrategy: dataset.backup!.restore,
            }))
    ));
}
