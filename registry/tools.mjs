import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const packageRoot = path.dirname(fileURLToPath(import.meta.url));
const baseline = '79c3e22bb9d01a653dbf457b5ac6cc5d7a322e1b';
const tests = [
    'utils/registryPort.test.ts',
    'utils/backupRoundtrip.test.ts',
    'utils/db.charGroups.test.ts',
    'utils/db.storyTheater.test.ts',
    'utils/backupCcParts.test.ts',
    'utils/preloadableLazy.test.ts',
];

function compareUpstream(git, target, ts) {
    function readSource(revision, file) {
        return ts.createSourceFile(file, git('show', revision + ':' + file), ts.ScriptTarget.Latest, true);
    }

    function schema(file) {
        const tables = new Map();
        const indexes = new Map();
        const unresolved = [];
        const literal = node => node && ts.isStringLiteralLike(node) ? node.text : undefined;
        const method = call => ts.isPropertyAccessExpression(call.expression)
            ? call.expression.name.text : call.expression.getText(file);

        // The public migration uses literal names and local const aliases.
        function findInitializer(node) {
            if (!node || !ts.isIdentifier(node)) return undefined;
            for (let scope = node.parent; scope; scope = scope.parent) {
                if (!ts.isBlock(scope) && !ts.isSourceFile(scope)) continue;
                for (const statement of scope.statements) {
                    if (!ts.isVariableStatement(statement)) continue;
                    const declaration = statement.declarationList.declarations.find(item =>
                        ts.isIdentifier(item.name) && item.name.text === node.text);
                    if (declaration) return declaration.initializer;
                }
            }
        }

        const storeName = node => literal(node) ?? literal(findInitializer(node));
        function visit(node) {
            if (ts.isCallExpression(node)) {
                const operation = method(node);
                const [name, key, options] = node.arguments;
                const line = () => file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1;
                if (operation === 'createStore' || operation === 'createObjectStore') {
                    const table = storeName(name);
                    if (table) tables.set(table, key?.getText(file) ?? '');
                    else unresolved.push(file.fileName + ':' + line() + ' ' + node.getText(file));
                } else if (operation === 'createIndex' && ts.isPropertyAccessExpression(node.expression)) {
                    const receiver = findInitializer(node.expression.expression);
                    const table = receiver && ts.isCallExpression(receiver) &&
                        ['objectStore', 'createObjectStore'].includes(method(receiver)) && storeName(receiver.arguments[0]);
                    const index = literal(name);
                    if (table && index) indexes.set(table + '.' + index, [key, options].map(item => item?.getText(file)).join(' '));
                    else unresolved.push(file.fileName + ':' + line() + ' ' + node.getText(file));
                }
            }
            ts.forEachChild(node, visit);
        }
        visit(file);
        return { tables, indexes, unresolved };
    }

    function snapshot(revision) {
        const types = readSource(revision, 'types.ts');
        const appIds = types.statements.find(node => ts.isEnumDeclaration(node) && node.name.text === 'AppID');
        const backup = types.statements.find(node => ts.isInterfaceDeclaration(node) && node.name.text === 'FullBackupData');
        if (!appIds || !backup) throw new Error('The upstream AppID or FullBackupData declaration has moved.');
        return {
            apps: new Map(appIds.members.map(member => [member.name.getText(types), member.initializer?.getText(types)])),
            backup: new Map(backup.members.filter(ts.isPropertySignature).map(member => [
                member.name.getText(types), (member.questionToken ? '? ' : '') + (member.type?.getText(types) ?? ''),
            ])),
            ...schema(readSource(revision, 'utils/db.ts')),
        };
    }

    const before = snapshot(baseline);
    const after = snapshot(target);
    for (const [heading, field] of [['App ID', 'apps'], ['中央数据库表', 'tables'], ['中央数据库索引', 'indexes'], ['备份字段', 'backup']]) {
        console.log('\n' + heading + '（' + before[field].size + ' → ' + after[field].size + '）');
        const names = [...new Set([...before[field].keys(), ...after[field].keys()])].sort();
        for (const name of names) {
            const left = before[field].get(name);
            const right = after[field].get(name);
            if (!before[field].has(name)) console.log('+ ' + name);
            else if (!after[field].has(name)) console.log('- ' + name);
            else if (left !== right) console.log('~ ' + name);
        }
    }
    if (before.unresolved.length || after.unresolved.length) {
        console.log('\n未解析的建表或建索引调用');
        for (const [label, entries] of [['基线', before.unresolved], ['目标', after.unresolved]]) {
            for (const entry of entries) console.log(label + ' ' + entry);
        }
    }
}

function verifyPackage(git, revision, dependencies) {
    const installedModules = fs.realpathSync(path.join(dependencies, 'node_modules'));
    const vitest = path.join(installedModules, 'vitest', 'vitest.mjs');
    if (!fs.existsSync(vitest)) throw new Error('Install the upstream dependencies or supply --deps first.');
    const tempRoot = fs.realpathSync(os.tmpdir());
    const prefix = 'sullyos-registry-verify-';
    const scratch = fs.mkdtempSync(path.join(tempRoot, prefix));
    const checkout = path.join(scratch, 'upstream');
    const archive = path.join(scratch, 'upstream.tar');
    const moduleLink = path.join(checkout, 'node_modules');
    const patch = path.join(packageRoot, 'integration.patch');
    const run = (program, args) => execFileSync(program, args, { cwd: checkout, stdio: 'inherit' });

    try {
        fs.mkdirSync(checkout);
        git('archive', '--format=tar', '--output=' + archive, revision);
        run('tar', ['-xf', archive]);
        run('git', ['apply', '--check', patch]);
        fs.cpSync(path.join(packageRoot, 'src'), checkout, { recursive: true, force: false, errorOnExist: true });
        run('git', ['apply', patch]);
        fs.symlinkSync(installedModules, moduleLink, process.platform === 'win32' ? 'junction' : 'dir');
        run(process.execPath, [vitest, 'run', ...tests, '--minWorkers=1', '--maxWorkers=1', '--pool=threads', '--no-cache']);
    } catch (error) {
        console.error('验包未通过，临时检出保留在 ' + scratch);
        throw error;
    }

    const resolved = fs.realpathSync(scratch);
    if (path.dirname(resolved) !== tempRoot || !path.basename(resolved).startsWith(prefix)) {
        throw new Error('Could not verify the temporary directory for cleanup.');
    }
    fs.unlinkSync(moduleLink);
    fs.rmSync(resolved, { recursive: true });
}

try {
    const { positionals, values } = parseArgs({
        allowPositionals: true,
        options: { ref: { type: 'string' }, deps: { type: 'string' } },
    });
    const [command, repo] = positionals;
    if (!['diff', 'verify'].includes(command) || !repo || positionals.length !== 2) {
        throw new Error('Usage: node tools.mjs <diff|verify> <upstream-git-directory> [--ref <commit>] [--deps <project-directory>]');
    }
    const upstream = path.resolve(repo);
    const dependencies = path.resolve(values.deps ?? upstream);
    const git = (...args) => execFileSync('git', args, { cwd: upstream, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
    const ref = values.ref ?? (command === 'diff' ? 'HEAD' : baseline);
    const revision = git('rev-parse', '--verify', '--end-of-options', ref + '^{commit}').trim();
    if (command === 'diff') {
        const require = createRequire(path.join(dependencies, 'package.json'));
        compareUpstream(git, revision, require('typescript'));
    } else {
        verifyPackage(git, revision, dependencies);
    }
} catch (error) {
    console.error(error.message);
    process.exitCode = typeof error.status === 'number' && error.status > 0 ? error.status : 1;
}
