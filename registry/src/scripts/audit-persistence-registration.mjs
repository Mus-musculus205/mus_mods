#!/usr/bin/env node
/** Independent static audit. Never imports application code or opens user storage. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const UNKNOWN = Symbol('unresolved');
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.vite', 'coverage', 'test', 'tests', '__tests__']);
const SOURCE_EXTENSIONS = /\.(?:[cm]?[jt]sx?|java|kt|sql)$/;
const TEST_FILE = /(?:\.(?:test|spec)\.[cm]?[jt]sx?$|\.d\.ts$)/;
const GETTERS = new Set(['getStoragePhysical', 'getStorageBinding', 'getStorageBindings', 'getStorageRecordKey', 'getStorageNamespace']);

function walk(root) {
    const result = [];
    function visit(directory) {
        for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
            if (entry.isSymbolicLink()) continue;
            const absolute = path.join(directory, entry.name);
            if (entry.isDirectory()) { if (!SKIP_DIRS.has(entry.name)) visit(absolute); }
            else if (SOURCE_EXTENSIONS.test(entry.name) && !TEST_FILE.test(entry.name)) result.push(absolute);
        }
    }
    visit(root);
    return result.sort();
}

const flatten = value => value === UNKNOWN ? [] : Array.isArray(value) ? value.flatMap(flatten) : [value];
const propertyName = node => node && (ts.isIdentifier(node) || ts.isStringLiteral(node) || ts.isNumericLiteral(node)) ? node.text : undefined;
function enclosingName(node) {
    let fallback;
    for (let cursor = node.parent; cursor; cursor = cursor.parent) {
        if (ts.isFunctionDeclaration(cursor) || ts.isMethodDeclaration(cursor)) return propertyName(cursor.name) ?? '<anonymous>';
        if ((ts.isArrowFunction(cursor) || ts.isFunctionExpression(cursor)) && (ts.isPropertyAssignment(cursor.parent) || ts.isVariableDeclaration(cursor.parent))) return propertyName(cursor.parent.name) ?? '<computed>';
        if (!fallback && ts.isVariableDeclaration(cursor)) fallback = propertyName(cursor.name);
    }
    return fallback ?? '<module>';
}

export function auditPersistence(rootDirectory, { sources } = {}) {
    const root = path.resolve(rootDirectory);
    const sourceEntries = sources ? Object.entries(sources).map(([name, text]) => [path.resolve(root, name), text])
        : walk(root).map(filename => [filename, fs.readFileSync(filename, 'utf8')]);
    const files = new Map();
    const native = [];
    let activeGetterTrace;
    for (const [absolute, text] of sourceEntries) {
        if (/\.(java|kt|sql)$/.test(absolute)) { native.push({ absolute, text }); continue; }
        const ast = ts.createSourceFile(absolute, text, ts.ScriptTarget.Latest, true, absolute.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
        files.set(absolute, { ast, text, locals: new Map(), imports: new Map(), memo: new Map() });
    }
    function resolveImport(filename, specifier) {
        if (!specifier.startsWith('.') && !specifier.startsWith('@/')) return undefined;
        const base = specifier.startsWith('@/') ? path.resolve(root, specifier.slice(2)) : path.resolve(path.dirname(filename), specifier);
        return [base, ...['.ts', '.tsx', '.js', '.mjs', '/index.ts', '/index.tsx'].map(ext => base + ext)].find(candidate => files.has(candidate));
    }
    for (const [filename, file] of files) {
        function collect(node) {
            if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
                // Retain lexical nodes; the evaluator resolves the nearest declaration before module scope.
                if (!file.locals.has(node.name.text)) file.locals.set(node.name.text, node.initializer);
            }
            if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
                const target = resolveImport(filename, node.moduleSpecifier.text);
                const clause = node.importClause;
                if (clause?.name) file.imports.set(clause.name.text, { target, exported: 'default' });
                if (clause?.namedBindings && ts.isNamedImports(clause.namedBindings)) {
                    for (const item of clause.namedBindings.elements) file.imports.set(item.name.text, { target, exported: item.propertyName?.text ?? item.name.text });
                } else if (clause?.namedBindings && ts.isNamespaceImport(clause.namedBindings)) {
                    file.imports.set(clause.namedBindings.name.text, { target, exported: '*' });
                }
            }
            ts.forEachChild(node, collect);
        }
        collect(file.ast);
    }
    function importedName(file, identifier) { return file.imports.get(identifier)?.exported ?? identifier; }
    function value(node, filename, trail = new Set()) {
        if (!node || trail.has(node)) return UNKNOWN;
        const next = new Set(trail).add(node);
        const file = files.get(filename);
        if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isNumericLiteral(node)) return ts.isNumericLiteral(node) ? Number(node.text) : node.text;
        if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
        if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
        if (node.kind === ts.SyntaxKind.NullKeyword) return null;
        if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isNonNullExpression(node)) return value(node.expression, filename, next);
        if (ts.isIdentifier(node)) {
            const imported = file.imports.get(node.text);
            // Locals with the same name in different functions must never resolve to one another.
            let scoped;
            for (let parent = node.parent; parent && !scoped; parent = parent.parent) {
                if (ts.isFunctionLike(parent) && parent.parameters.some(parameter => ts.isIdentifier(parameter.name) && parameter.name.text === node.text)) return UNKNOWN;
                if (!ts.isBlock(parent) && !ts.isSourceFile(parent)) continue;
                for (const statement of parent.statements) if (ts.isVariableStatement(statement)) {
                    for (const declaration of statement.declarationList.declarations) {
                        if (ts.isIdentifier(declaration.name) && declaration.name.text === node.text) {
                            if (!(statement.declarationList.flags & ts.NodeFlags.Const)) return UNKNOWN;
                            scoped = { initializer: declaration.initializer };
                        }
                        if (ts.isArrayBindingPattern(declaration.name) || ts.isObjectBindingPattern(declaration.name)) {
                            declaration.name.elements.forEach((element, index) => {
                                if (ts.isBindingElement(element) && ts.isIdentifier(element.name) && element.name.text === node.text) {
                                    scoped = { initializer: declaration.initializer, key: ts.isArrayBindingPattern(declaration.name) ? index : propertyName(element.propertyName ?? element.name) };
                                }
                            });
                        }
                    }
                }
            }
            if (!scoped) return imported?.target && imported.exported !== '*' ? value(files.get(imported.target).locals.get(imported.exported), imported.target, next) : UNKNOWN;
            const resolved = value(scoped.initializer, filename, next);
            return scoped.key === undefined ? resolved : resolved === UNKNOWN ? UNKNOWN : resolved?.[scoped.key] ?? UNKNOWN;
        }
        if (ts.isArrayLiteralExpression(node)) return node.elements.map(item => value(item, filename, next));
        if (ts.isObjectLiteralExpression(node)) {
            const object = {};
            for (const item of node.properties) {
                if (ts.isPropertyAssignment(item)) object[propertyName(item.name) ?? '<computed>'] = value(item.initializer, filename, next);
                else if (ts.isShorthandPropertyAssignment(item)) object[item.name.text] = value(item.name, filename, next);
                else if (ts.isSpreadAssignment(item)) { const spread = value(item.expression, filename, next); if (spread === UNKNOWN) return UNKNOWN; Object.assign(object, spread); }
            }
            return object;
        }
        if (ts.isTemplateExpression(node)) {
            let result = node.head.text;
            for (const item of node.templateSpans) {
                const part = value(item.expression, filename, next);
                result += part === UNKNOWN ? '${dynamic}' : String(part);
                result += item.literal.text;
            }
            return result;
        }
        if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
            const left = value(node.left, filename, next), right = value(node.right, filename, next);
            return left === UNKNOWN || right === UNKNOWN ? UNKNOWN : left + right;
        }
        if (ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)) {
            if (ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression)) {
                const imported = file.imports.get(node.expression.text);
                if (imported?.target && imported.exported === '*') return value(files.get(imported.target).locals.get(node.name.text), imported.target, next);
            }
            const object = value(node.expression, filename, next);
            const key = ts.isPropertyAccessExpression(node) ? node.name.text : value(node.argumentExpression, filename, next);
            return object !== UNKNOWN && object != null && key !== UNKNOWN && key in Object(object) ? object[key] : UNKNOWN;
        }
        if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
            const name = importedName(file, node.expression.text);
            if (name === 'defineRegistryModule') return value(node.arguments[0], filename, next);
            if (name === 'getTransferField') {
                const module = value(node.arguments[0], filename, next), id = value(node.arguments[1], filename, next);
                const dataset = module !== UNKNOWN && module?.datasets?.find(item => item.id === id);
                return dataset?.transfer?.length === 1 ? dataset.transfer[0].field : UNKNOWN;
            }
            if (GETTERS.has(name)) {
                activeGetterTrace?.add(`${relative(filename)}:${node.getStart()}`);
                const module = value(node.arguments[0], filename, next), id = value(node.arguments[1], filename, next), backend = value(node.arguments[2], filename, next);
                if (module === UNKNOWN || !Array.isArray(module?.datasets)) return UNKNOWN;
                const dataset = module.datasets.find(item => item.id === id);
                if (!dataset) return UNKNOWN;
                const bindings = dataset.storage.filter(item => backend === UNKNOWN || item.backend === backend);
                if (name === 'getStorageBindings') return bindings;
                if (bindings.length !== 1) return UNKNOWN;
                if (name === 'getStorageBinding') return bindings[0];
                if (name === 'getStoragePhysical') return bindings[0].physical;
                return bindings[0].selector?.value ?? UNKNOWN;
            }
        }
        return UNKNOWN;
    }
    const relative = filename => path.relative(root, filename).replaceAll('\\', '/');
    const location = (filename, node) => ({ file: relative(filename), line: files.get(filename).ast.getLineAndCharacterOfPosition(node.getStart()).line + 1, function: enclosingName(node) });
    const modules = [], bindings = [], findings = [], runtimeGetters = [], facadeCalls = [], serializerPrefixes = [];
    for (const [filename, file] of files) {
        for (const diagnostic of file.ast.parseDiagnostics) findings.push({ status: 'AMBIGUOUS', kind: 'source-syntax', file: relative(filename), line: file.ast.getLineAndCharacterOfPosition(diagnostic.start ?? 0).line + 1, reason: ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n') });
    }
    for (const [filename, file] of files) {
        if (!relative(filename).startsWith('registry/')) continue;
        function inspect(node) {
            if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && importedName(file, node.expression.text) === 'defineRegistryModule') {
                const module = value(node.arguments[0], filename);
                if (module === UNKNOWN || !Array.isArray(module.datasets)) findings.push({ status: 'AMBIGUOUS', kind: 'registry-definition', ...location(filename, node), reason: 'Registry definition cannot be statically interpreted.' });
                else {
                    modules.push({ domain: module.domain, completeness: module.completeness, file: relative(filename), datasets: module.datasets.length });
                    if (module.completeness !== 'COMPLETE') findings.push({ status: 'INCOMPLETE', kind: 'registry-module', ...location(filename, node), domain: module.domain, reason: `Module is ${String(module.completeness)}.` });
                    for (const dataset of module.datasets) {
                        if (!dataset || typeof dataset !== 'object' || !Array.isArray(dataset.storage) || !Array.isArray(dataset.transfer)) {
                            findings.push({ status: 'AMBIGUOUS', kind: 'registry-dataset', ...location(filename, node), domain: module.domain, reason: 'Dataset storage/transfer must be statically resolved arrays.' });
                            continue;
                        }
                        for (const binding of dataset.storage ?? []) bindings.push({ ...binding, dataset: dataset.id, role: dataset.role, backup: dataset.backup, transfer: dataset.transfer ?? [], domain: module.domain, completeness: module.completeness, registryFile: relative(filename) });
                    }
                }
            }
            ts.forEachChild(node, inspect);
        }
        inspect(file.ast);
    }
    function storageReceiver(node, filename, seen = new Set()) {
        if (!node || seen.has(node)) return undefined;
        seen.add(node);
        if (ts.isIdentifier(node)) {
            if (node.text === 'localStorage') return 'local-storage';
            if (node.text === 'sessionStorage') return 'session-storage';
            const initializer = files.get(filename).locals.get(node.text);
            return initializer ? storageReceiver(initializer, filename, seen) : undefined;
        }
        if (ts.isPropertyAccessExpression(node) && ['localStorage', 'sessionStorage'].includes(node.name.text)) return node.name.text === 'localStorage' ? 'local-storage' : 'session-storage';
        return undefined;
    }
    const surfaces = [];
    function record(filename, node, backend, addressNode, operation, kind = 'storage-call') {
        activeGetterTrace = new Set();
        const resolved = value(addressNode, filename);
        const getterSources = [...activeGetterTrace];
        activeGetterTrace = undefined;
        const addresses = flatten(resolved);
        if (!addresses.length) surfaces.push({ ...location(filename, node), backend, address: null, expression: addressNode?.getText().slice(0, 180) ?? '<none>', operation, kind, unresolved: true, getterSources });
        for (const address of addresses) {
            if (typeof address !== 'string') surfaces.push({ ...location(filename, node), backend, address: null, expression: addressNode?.getText().slice(0, 180), operation, kind, unresolved: true });
            else surfaces.push({ ...location(filename, node), backend, address, operation, kind, unresolved: address.includes('${dynamic}'), getterSources });
        }
    }
    for (const [filename, file] of files) {
        if (relative(filename).startsWith('registry/') || relative(filename).startsWith('scripts/')) continue;
        function inspect(node) {
            if (ts.isElementAccessExpression(node) || ts.isPropertyAccessExpression(node)) {
                const backend = storageReceiver(node.expression, filename);
                const methodNames = new Set(['getItem', 'setItem', 'removeItem', 'clear', 'key', 'length']);
                if (backend && !(ts.isPropertyAccessExpression(node) && methodNames.has(node.name.text))) {
                    const address = ts.isElementAccessExpression(node) ? node.argumentExpression : ts.factory.createStringLiteral(node.name.text);
                    const write = ts.isBinaryExpression(node.parent) && node.parent.left === node && node.parent.operatorToken.kind === ts.SyntaxKind.EqualsToken;
                    const remove = ts.isDeleteExpression(node.parent);
                    record(filename, node, backend, address, remove ? 'delete-property' : write ? 'write-property' : 'read-property');
                }
            }
            if (ts.isCallExpression(node)) {
                if (ts.isIdentifier(node.expression)) {
                    const name = importedName(file, node.expression.text);
                    if (GETTERS.has(name)) {
                        const module = value(node.arguments[0], filename), dataset = value(node.arguments[1], filename);
                        const resolved = value(node, filename);
                        runtimeGetters.push({ ...location(filename, node), sourceId: `${relative(filename)}:${node.getStart()}`, dataset: dataset === UNKNOWN ? null : dataset, getter: name, domain: module === UNKNOWN ? null : module.domain, resolved: resolved !== UNKNOWN });
                        if (resolved === UNKNOWN || module?.completeness !== 'COMPLETE') findings.push({ status: 'AMBIGUOUS', kind: 'runtime-getter', ...location(filename, node), dataset: dataset === UNKNOWN ? null : dataset, reason: 'Getter is unresolved or its Registry module cannot be a runtime authority.' });
                    }
                    if (['createStore', 'createObjectStore', 'deleteObjectStore'].includes(name)) record(filename, node, 'indexeddb', node.arguments[0], name, 'storage-definition');
                    if (['runIndexedDbTransaction', 'readBackupStore', 'replaceBackupStore'].includes(name)) record(filename, node, 'indexeddb', node.arguments[1], name);
                }
                if (ts.isPropertyAccessExpression(node.expression)) {
                    const method = node.expression.name.text, receiver = node.expression.expression;
                    if (method === 'startsWith') {
                        const prefix = value(node.arguments[0], filename);
                        if (typeof prefix === 'string') serializerPrefixes.push({ ...location(filename, node), prefix });
                    }
                    const backend = storageReceiver(receiver, filename);
                    if (backend && ['getItem', 'setItem', 'removeItem', 'clear', 'key'].includes(method)) {
                        record(filename, node, backend, node.arguments[0], method);
                    } else if (['objectStore', 'createObjectStore', 'deleteObjectStore'].includes(method)) record(filename, node, 'indexeddb', node.arguments[0], method, method === 'objectStore' ? 'storage-call' : 'storage-definition');
                    else if (method === 'transaction') record(filename, node, 'indexeddb', node.arguments[0], method);
                    else if (['open', 'deleteDatabase'].includes(method) && receiver.getText().includes('indexedDB')) record(filename, node, 'indexeddb-database', node.arguments[0], method, 'database-definition');
                    else if (['open', 'delete'].includes(method) && /^caches$|\.caches$/.test(receiver.getText())) record(filename, node, 'cache-storage', node.arguments[0], method);
                    else if (method === 'from' && /supabase|client/i.test(receiver.getText())) record(filename, node, 'supabase', node.arguments[0], method);
                    else if (['writeFile', 'readFile', 'deleteFile', 'mkdir', 'rmdir', 'readdir'].includes(method) && /Filesystem|filesystem/.test(receiver.getText())) {
                        const options = node.arguments[0];
                        const address = options && ts.isObjectLiteralExpression(options) ? options.properties.find(item => ts.isPropertyAssignment(item) && propertyName(item.name) === 'path')?.initializer : undefined;
                        record(filename, node, 'filesystem', address, method);
                    } else if (['get', 'set', 'remove'].includes(method) && /Preferences/.test(receiver.getText())) {
                        const options = node.arguments[0];
                        const address = options && ts.isObjectLiteralExpression(options) ? options.properties.find(item => ts.isPropertyAssignment(item) && propertyName(item.name) === 'key')?.initializer : undefined;
                        record(filename, node, 'native-preferences', address, method);
                    } else if (['query', 'execute', 'run', 'exec', 'prepare', 'createConnection'].includes(method) && /sqlite|database|sql|connection/i.test(receiver.getText())) {
                        record(filename, node, 'native-sqlite', node.arguments[0], method);
                    }
                    // A facade call is not another authority. Its named implementation is emitted separately below.
                    else if (ts.isIdentifier(receiver) && ['DB', 'database'].includes(receiver.text)) {
                        const imported = file.imports.get(receiver.text);
                        const target = imported?.target;
                        const object = target && files.get(target)?.locals.get(imported.exported);
                        const exists = (object && ts.isObjectLiteralExpression(object) && object.properties.some(item => propertyName(item.name) === method))
                            || (imported?.exported === '*' && target && files.get(target).ast.statements.some(item => ts.isFunctionDeclaration(item) && item.name?.text === method));
                        facadeCalls.push({ ...location(filename, node), method, implementation: exists ? `${relative(target)}#${method}` : null });
                        if (!exists) findings.push({ status: 'AMBIGUOUS', kind: 'db-facade', ...location(filename, node), method, reason: 'Named facade implementation could not be located; no runtime ownership inferred.' });
                    }
                }
            }
            ts.forEachChild(node, inspect);
        }
        inspect(file.ast);
    }
    // Native/server declarations are surfaced even when their dynamic database identity cannot be resolved.
    for (const file of native) {
        file.text.split(/\r?\n/).forEach((line, index) => {
            if (/SQLiteDatabase|SQLiteOpenHelper|openOrCreateDatabase|CREATE\s+TABLE|SharedPreferences|getSharedPreferences|FileOutputStream|writeText\(/i.test(line)) {
                findings.push({ status: 'AMBIGUOUS', kind: 'native-boundary', file: relative(file.absolute), line: index + 1, reason: 'Native persistence declaration requires database/path identity evidence; TypeScript ownership is insufficient.' });
            }
        });
    }
    function matches(surface, binding) {
        if (binding.backend !== surface.backend || typeof binding.physical !== 'string' || !surface.address) return false;
        if (binding.physical === surface.address) return true;
        if (binding.selector?.kind === 'namespace' || binding.selector?.kind === 'key-prefix' || binding.selector?.kind === 'prefix') {
            const prefix = binding.selector.value;
            return typeof prefix === 'string' && surface.address.startsWith(prefix);
        }
        return false;
    }
    function projection(binding) {
        return binding.role === 'cache' || binding.role === 'projection' || binding.selector?.value?.startsWith?.('ls_mirror_v1.');
    }
    function parent(binding) {
        return binding.transfer.length > 0 && binding.transfer.every(item => item.viaParent === true);
    }
    const addressOwners = new Map();
    for (const binding of bindings) {
        if (typeof binding.physical !== 'string') continue;
        const key = `${binding.backend}:${binding.physical}`;
        if (!addressOwners.has(key)) addressOwners.set(key, []);
        addressOwners.get(key).push(binding);
    }
    for (const [address, group] of addressOwners) {
        const carriers = group.filter(binding => !binding.selector && !projection(binding) && !parent(binding));
        const ids = [...new Set(carriers.map(item => item.dataset))];
        if (ids.length > 1) findings.push({ status: 'AUTHORITY_CONFLICT', kind: 'whole-address-owners', address, datasets: ids, reason: 'Multiple independent whole-address owners; field/parent/cache views have been excluded.' });
        for (const binding of group.filter(parent)) {
            // Mixed backup maps can carry keys from other domains without claiming their whole namespace.
            const carrierDatasets = bindings.filter(candidate => !parent(candidate) && candidate.transfer.some(item => binding.transfer.some(view => view.field === item.field)));
            const actualSerializer = serializerPrefixes.find(item => binding.backend === 'local-storage' && binding.physical.startsWith(item.prefix)
                && surfaces.some(surface => surface.file === item.file && surface.backend === 'local-storage')
                && runtimeGetters.some(getter => getter.file === item.file && carrierDatasets.some(candidate => candidate.dataset === getter.dataset)));
            if (!carriers.length && !actualSerializer) findings.push({ status: 'AMBIGUOUS', kind: 'parent-carrier', address, dataset: binding.dataset, reason: 'viaParent declared without a registered primary carrier or source-backed mixed-map serializer.' });
        }
        const selected = group.filter(item => item.selector && !projection(item) && !parent(item));
        for (let i = 0; i < selected.length; i++) for (let j = i + 1; j < selected.length; j++) {
            const left = selected[i], right = selected[j];
            if (left.dataset === right.dataset || left.backup?.restore === 'custom' || right.backup?.restore === 'custom') continue;
            const leftValues = left.selector.values ?? [left.selector.value], rightValues = right.selector.values ?? [right.selector.value];
            if (left.selector.kind === right.selector.kind && leftValues.some(item => item !== undefined && rightValues.includes(item))) findings.push({ status: 'AUTHORITY_CONFLICT', kind: 'selected-address-owners', address, datasets: [left.dataset, right.dataset], reason: 'Independent bindings claim the same selected address.' });
        }
    }
    const audited = surfaces.map(surface => {
        const candidates = bindings.filter(binding => matches(surface, binding));
        const exactPrefix = candidates.some(binding => ['namespace', 'key-prefix', 'prefix'].includes(binding.selector?.kind) && surface.address?.startsWith(binding.selector.value));
        const selectedOnly = candidates.length > 0 && candidates.every(binding => binding.selector) && !exactPrefix;
        const status = surface.backend === 'indexeddb-database' || selectedOnly ? 'AMBIGUOUS' : surface.unresolved && !exactPrefix ? 'AMBIGUOUS' : candidates.length ? candidates.some(item => item.completeness !== 'COMPLETE') ? 'INCOMPLETE' : 'COVERED' : surface.unresolved ? 'AMBIGUOUS' : 'UNREGISTERED';
        return { ...surface, status, datasets: [...new Set(candidates.map(item => item.dataset))],
            ...(surface.backend === 'indexeddb-database' ? { reason: 'Registry storage physicals currently identify stores, not database names. Database-to-store ownership requires explicit flow evidence.' } : {}),
            ...(selectedOnly ? { reason: 'Only selected rows/fields are registered. An address-level operation cannot prove that its actual key/payload lies in those partitions.' } : {}),
            currentEvidence: candidates.map(item => ({ registryFile: item.registryFile, dataset: item.dataset, completeness: item.completeness, selector: item.selector ?? null })),
            runtimeDerivation: runtimeGetters.filter(item => surface.getterSources?.includes(item.sourceId)),
            authorityOwnership: candidates.map(item => ({ dataset: item.dataset, role: item.role, relationship: projection(item) ? 'projection/cache' : parent(item) ? 'parent-view' : item.selector ? 'selected-view' : 'primary-carrier' })) };
    });
    for (const getter of runtimeGetters) {
        if (getter.resolved && !surfaces.some(surface => surface.getterSources?.includes(getter.sourceId))) {
            findings.push({ status: 'AMBIGUOUS', kind: 'runtime-disconnected', ...getter, reason: 'Resolved Registry getter is not traced into a recognized physical-address call. Namespace/record-key helpers may require manual function-flow evidence.' });
        }
    }
    for (const facade of facadeCalls) {
        if (facade.implementation) {
            const [file, fn] = facade.implementation.split('#');
            facade.datasets = [...new Set(audited.filter(surface => surface.file === file && surface.function === fn).flatMap(surface => surface.datasets))];
            facade.status = facade.datasets.length ? 'IMPLEMENTATION_TRACED' : 'AMBIGUOUS';
            if (!facade.datasets.length) findings.push({ status: 'AMBIGUOUS', kind: 'db-facade-flow', ...facade, reason: 'Facade exists but no direct storage binding is statically traced; delegated helper needs flow evidence.' });
        }
    }
    const statusCounts = {};
    for (const item of [...audited, ...findings]) statusCounts[item.status] = (statusCounts[item.status] ?? 0) + 1;
    const failures = [...audited, ...findings].filter(item => item.status !== 'COVERED');
    const unregisteredAddresses = new Map();
    for (const surface of audited.filter(item => item.status === 'UNREGISTERED')) {
        const key = `${surface.backend}:${surface.address}`;
        if (!unregisteredAddresses.has(key)) unregisteredAddresses.set(key, { backend: surface.backend, address: surface.address, evidence: [] });
        unregisteredAddresses.get(key).evidence.push({ file: surface.file, line: surface.line, operation: surface.operation });
    }
    return {
        schemaVersion: 1, root, generatedAt: new Date().toISOString(),
        scope: { sourceFiles: sourceEntries.length, excludes: [...SKIP_DIRS, '*.test.*', '*.spec.*', '*.d.ts', 'symlink targets'],
            limitations: ['Static source evidence does not prove runtime transaction behavior.', 'Dynamic keys without an exact registered namespace are AMBIGUOUS.', 'Native declarations and unknown database identities require secondary review.', 'Cache classification follows explicit Registry role/ls_mirror selectors; it does not prove bidirectional reconciliation.', 'SQL/framework/plugin calls outside recognised syntax require secondary review; this is not a completeness proof for arbitrary languages.'] },
        status: failures.length ? 'FAIL' : 'PASS', statusCounts,
        authorityStatus: findings.some(item => item.status === 'AUTHORITY_CONFLICT') ? 'CONFLICT_DETECTED' : 'NO_CONFLICT_IN_RESOLVED_OWNERS',
        unregisteredAddresses: [...unregisteredAddresses.values()], modules, runtimeGetters, facadeCalls, surfaces: audited, findings,
    };
}

function main() {
    const args = process.argv.slice(2);
    const rootIndex = args.indexOf('--root'), outputIndex = args.indexOf('--json');
    const root = rootIndex === -1 ? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') : path.resolve(args[rootIndex + 1]);
    const report = auditPersistence(root);
    const json = JSON.stringify(report, (_key, item) => item === UNKNOWN ? '<unresolved>' : item, 2) + '\n';
    if (outputIndex !== -1) fs.writeFileSync(path.resolve(args[outputIndex + 1]), json, 'utf8');
    else process.stdout.write(json);
    process.stderr.write(`Persistence audit ${report.status}: ${JSON.stringify(report.statusCounts)}; ${report.scope.sourceFiles} source files.\n`);
    process.exitCode = report.status === 'PASS' ? 0 : 1;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
