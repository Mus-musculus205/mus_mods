export type DatasetRole =
    | 'user-data'
    | 'config'
    | 'derived'
    | 'cache'
    | 'journal'
    | 'runtime';

export interface DatasetDefinition {
    id: string;
    role: DatasetRole;
    description?: string;
    storage: readonly StorageDeclaration[];
    transfer: readonly TransferDeclaration[];
    /** Non-persistent state; owner/state names are source evidence, never storage addresses. */
    runtime?: {
        owner: string;
        states: readonly string[];
        lifecycle: string;
    };
    /** Native implementations own fixed addresses; evidence links the actual adapter, not a fake TS resolver. */
    nativeOwner?: {
        sources: readonly string[];
        adapter: string;
        operations: readonly string[];
    };
    backup?: {
        policy: 'include' | 'exclude' | 'device-local' | 'secret';
        restore: 'replace' | 'merge' | 'custom' | 'none';
        reason?: string;
        /** Restore progress label; required on the owner of a wire field. */
        label?: string;
        /** false: rows never embed images, so archives skip media extraction for them. */
        media?: false;
        /** Archive modes that carry this dataset. Omitted means full and text_only. */
        modes?: readonly BackupArchiveMode[];
    };
}

export type BackupArchiveMode = 'full' | 'text_only' | 'media_only';

export type StorageBackend =
    | 'indexeddb'
    | 'local-storage'
    | 'session-storage'
    | 'supabase'
    | 'native-sqlite'
    | 'filesystem'
    | 'http-cache'
    | 'native-preferences';

export type StorageSelector =
    | { kind: 'record-key'; value: string }
    | { kind: 'record-keys'; values: readonly string[] }
    | { kind: 'field'; value: string }
    | { kind: 'fields'; values: readonly string[] }
    | { kind: 'field-path'; value: string }
    | { kind: 'id-prefix'; value: string }
    | { kind: 'namespace'; value: string };

export interface StorageDeclaration {
    backend: StorageBackend;
    physical: string;
    selector?: StorageSelector;
}

export type TransferDirection = 'export-import' | 'import-only';
export type TransferCompatibility = 'current' | 'legacy';

export interface TransferDeclaration {
    field: string;
    direction: TransferDirection;
    compatibility: TransferCompatibility;
    /** Selected localStorage values carried by an existing shared backup map, not a competing field owner. */
    viaParent?: true;
    /** Omitted means the existing FullBackupData contract. */
    scope?: 'full-backup' | 'avatar-model-backup';
}

export type IndexedDbKeyPath = string | readonly string[];

/** Current AetherOS_Data object store shape; versions and migration history live in utils/migrations. */
export interface ObjectStoreSchema {
    physical: string;
    keyPath: IndexedDbKeyPath;
    autoIncrement?: true;
    /** Non-unique, single-entry indexes. */
    indexes?: readonly { name: string; keyPath: IndexedDbKeyPath }[];
}

interface RegistryModuleBase {
    domain: string;
    datasets: readonly DatasetDefinition[];
    /** AetherOS_Data stores this domain owns; every store is declared by exactly one domain. */
    objectStores?: readonly ObjectStoreSchema[];
}

/**
 * coverageNotes (2026-11-25): an incomplete module (PARTIAL / AUDIT_ONLY) must say what it still lacks; a COMPLETE
 * module may keep its review record or omit the field. defineRegistryModule checks the same at runtime and rejects
 * an empty list or a blank line.
 */
export type RegistryModule = RegistryModuleBase & (
    | { completeness: 'COMPLETE'; coverageNotes?: readonly string[] }
    | { completeness: 'PARTIAL' | 'AUDIT_ONLY'; coverageNotes: readonly [string, ...string[]] }
);

/** Query results only: dataset identity always comes from the parent declaration. */
export interface StorageBinding extends StorageDeclaration { dataset: string }
export interface TransferBinding extends TransferDeclaration { dataset: string }
