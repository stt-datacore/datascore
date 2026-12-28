import fs from 'fs';
import { BattleRunBase, BattleRunCache } from './scoring';
import { AllBosses } from '../../../website/src/utils/shiputils';
import { CrewMember } from '../../../website/src/model/crew';
import { Ship } from '../../../website/src/model/ship';
import { MetaCache, MetaCacheEntry } from './paracalc';

export const CACHE_VERSION = 8.0;
export const META_CACHE_VERSION = 1.0;

export function readMetaCache(cacheFile: string, purge_outdated = true) {
    let cached = {} as MetaCache;
    if (fs.existsSync(cacheFile)) {
        if (purge_outdated) {
            console.log("Purging meta cache...");
            fs.unlinkSync(cacheFile);
        }
        else {
            console.log("Loading meta cache...");
            cached = JSON.parse(fs.readFileSync(cacheFile, 'utf-8'));
            let test = Object.values(cached)[0];
            if (cached && !test[0].version || test[0].version < META_CACHE_VERSION) {
                console.log("Purging outdated meta cache...");
                fs.unlinkSync(cacheFile);
                cached = {};
            }
        }
    }
    return cached;
}


export function writeMetaCache(runs: MetaCacheEntry[] | MetaCache, cacheFile?: string): MetaCache {
    if (Array.isArray(runs)) {
        let obj = {} as MetaCache;
        for (let r of runs) {
            if (!r?.ship) continue;
            obj[r.ship] ??= [];
            obj[r.ship].push(r)
        }
        runs = obj;
    }
    if (cacheFile) {
        fs.writeFileSync(cacheFile, JSON.stringify(runs));
    }
    return runs;
}

function ensureFolder(cacheDir: string, ship: string) {
    const folder = `./${cacheDir}`;
    if (!fs.existsSync(folder)) {
        fs.mkdirSync(folder);
    }
    const shipdir = `${folder}/${ship}`;
    if (!fs.existsSync(shipdir)) {
        fs.mkdirSync(shipdir);
    }
}

export function readBattleCache(cacheDir: string, ships: string[], cacheFile: string, purge_outdated = true) {
    let fullcache = [] as BattleRunCache[][];

    const folder = `./${cacheDir}`;
    if (!fs.existsSync(folder)) {
        fs.mkdirSync(folder);
    }
    for(let ship of ships) {
        let cached = [] as BattleRunCache[];
        const shipdir = `${folder}/${ship}`;
        if (!fs.existsSync(shipdir)) {
            fs.mkdirSync(shipdir);
        }
        const cache_file = `${shipdir}/${cacheFile}`;
        if (fs.existsSync(cache_file)) {
            if (purge_outdated) {
                console.log(`Purging '${ship}' battle run cache...`);
                fs.unlinkSync(cache_file);
            }
            else {
                console.log(`Loading '${ship}' battle run cache...`);
                cached = JSON.parse(fs.readFileSync(cache_file, 'utf-8'));
                if (cached.length && !cached[0].version || cached[0].version < CACHE_VERSION) {
                console.log(`Purging outdated battle run cache for '${ship}'...`);
                    fs.unlinkSync(cache_file);
                    cached = [].slice();
                }
            }
        }
        if (cached.length) {
            fullcache.push(cached);
        }
    }

    let results = fullcache.flat();
    fullcache.forEach(c => c.length = 0);
    fullcache.length = 0;
    return results;
}

export function battleRunsToCache(runs: BattleRunBase[], cacheDir?: string, cacheFile?: string): BattleRunCache[] {
    const ship_map = {} as {[key:string]: BattleRunCache[] };
    runs.forEach(run => {
        let newrun = {
            ...run,
            crew: typeof run.crew === 'string' ? run.crew : (run.crew?.symbol ?? ''),
            ship: run.ship?.symbol,
            boss: run.boss?.id,
            opponent: run.opponent?.symbol,
            version: CACHE_VERSION,
            reference_battle: !!run.reference_battle
        };
        if ((!!newrun.crew || !!newrun.reference_battle) && !!newrun.ship) {
            ship_map[newrun.ship] ??= [];
            ship_map[newrun.ship].push(newrun);
        }
    });
    let ships = Object.keys(ship_map);
    let final_results = [] as BattleRunCache[];
    for(let ship of ships) {
        let ship_res = ship_map[ship];
        if (!ship_res?.length) continue;
        // let idx = final_results.length;
        // let count = ship_res.length;
        //final_results.length += count;
        if (cacheDir && cacheFile) {
            ensureFolder(cacheDir, ship);
            const cache_file = `./${cacheDir}/${ship}/${cacheFile}`;
            let jsontext = JSON.stringify(ship_res);
            fs.writeFileSync(cache_file, jsontext);
            jsontext = "";
        }
        final_results = final_results.concat(ship_res);
        ship_res.length = 0;
    }
    return final_results;
}

export function cacheToBattleRuns(ships: Ship[], crew: CrewMember[], cached: BattleRunCache[]): BattleRunBase[] {
    return cached.map(run => ({
        ...run,
        crew: run.crew && typeof run.crew === 'string' ? crew.find(c => c.symbol === run.crew) : (run.crew ? run.crew : undefined),
        ship: ships.find(c => c.symbol === run.ship)!,
        boss: run.boss && (run.boss as any) !== 'undefined' ? AllBosses.find(c => c.id === run.boss) : undefined,
        opponent: run.opponent ? ships.find(c => c.symbol === run.opponent) : undefined
    })).filter(f => (!!f.crew || !!f.reference_battle) && !!f.ship);
}
