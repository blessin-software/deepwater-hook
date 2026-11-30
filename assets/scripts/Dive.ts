// Distances are in world pixels. Four pixels of line represent one metre.
export const WIDTH = 360;
export const SURFACE = 166;
export const METRE = 4;
const ROW_GAP = 76;
const STANDARD_SWIM_SPEED = [24, 71] as const;

export const CATALOG = [
    { id: 'sardine', name: '青鳞沙丁鱼', min: 0, base: 8, color: '#68c7ad', kind: '生物', speed: STANDARD_SWIM_SPEED },
    { id: 'clownfish', name: '珊瑚小丑鱼', min: 18, base: 14, color: '#ff955c', kind: '生物', speed: STANDARD_SWIM_SPEED },
    { id: 'pearl', name: '月光珍珠', min: 38, base: 32, color: '#f4dacf', kind: '宝物', speed: [0, 0] },
    { id: 'mackerel', name: '银背鲭鱼', min: 45, max: 105, base: 36, color: '#a3d9cd', kind: '生物', speed: [105, 140] },
    { id: 'bonito', name: '蓝鳍鲣鱼', min: 60, max: 120, base: 45, color: '#589de8', kind: '生物', speed: [135, 170] },
    { id: 'barracuda', name: '金梭鱼', min: 75, max: 135, base: 54, color: '#eac25f', kind: '生物', speed: [165, 200] },
    { id: 'squid', name: '紫灯乌贼', min: 80, base: 48, color: '#cd98d6', kind: '生物', speed: STANDARD_SWIM_SPEED },
    { id: 'chest', name: '沉船金匣', min: 140, base: 95, color: '#e6ad50', kind: '宝物', speed: [0, 0] },
] as const;

export type Entry = typeof CATALOG[number];
export type Phase = 'ready' | 'sinking' | 'hauling';
export interface Target { entry: Entry; x: number; depth: number; facing: number; row: number }
export interface Logbook { coins: number; best: number; caught: Record<string, number> }

export function readLog(raw: string | null): Logbook {
    let data;
    try { data = JSON.parse(raw || '{}'); } catch { data = {}; }
    const count = (v: unknown) => typeof v === 'number' && Number.isSafeInteger(v) && v > 0 ? v : 0;
    const caught: Record<string, number> = {};
    for (const e of CATALOG) caught[e.id] = count(data?.caught?.[e.id]);
    return { coins: count(data?.coins), best: count(data?.best), caught };
}

// Generate each row from its index, so a long descent has constant memory cost.
function noise(seed: number, row: number, channel: number): number {
    let h = seed ^ Math.imul(row + 1, 0x4c11db7) ^ Math.imul(channel + 1, 0x45d9f3b);
    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export class Dive {
    phase: Phase = 'ready';
    x = WIDTH / 2;
    aim = this.x;
    depth = 0;
    time = 0;
    cargo: Target | null = null;
    lastCatch = '';
    private seed = Math.floor(Math.random() * 2147483647);

    get scroll(): number { return Math.max(0, this.depth - 225); }
    get metres(): number { return Math.floor(this.depth / METRE); }

    cast() {
        if (this.phase !== 'ready') return;
        this.phase = 'sinking';
        this.lastCatch = '';
    }

    targetAt(row: number): Target {
        const depth = 62 + row * ROW_GAP + noise(this.seed, row, 0) * 18;
        const metres = depth / METRE;
        const eligible = CATALOG.filter(entry => entry.min <= metres && (!('max' in entry) || metres <= entry.max));
        const entry = eligible[Math.floor(noise(this.seed, row, 1) * eligible.length)];
        const [minSpeed, maxSpeed] = entry.speed;
        const speed = minSpeed + noise(this.seed, row, 2) * (maxSpeed - minSpeed);
        const lane = WIDTH - 48;
        const pos = (noise(this.seed, row, 3) * lane * 2 + this.time * speed) % (lane * 2);
        return { entry, depth, x: 24 + (pos < lane ? pos : lane * 2 - pos), facing: pos < lane ? 1 : -1, row };
    }

    visible(): Target[] {
        const first = Math.max(0, Math.floor((this.scroll - 96) / ROW_GAP));
        const last = Math.ceil((this.scroll + 450) / ROW_GAP);
        const targets: Target[] = [];
        for (let row = first; row <= last; row++) {
            if (row !== this.cargo?.row) targets.push(this.targetAt(row));
        }
        return targets;
    }

    // Called in small time steps so steering and collision agree on slow devices.
    step(dt: number, log: Logbook): boolean {
        this.time += dt;
        if (this.phase === 'ready') return false;
        if (this.phase === 'sinking') {
            this.x += Math.sign(this.aim - this.x) * Math.min(Math.abs(this.aim - this.x), 235 * dt);
            this.depth += 97 * dt;
            const row = Math.max(0, Math.round((this.depth - 70) / ROW_GAP));
            const target = this.targetAt(row);
            if (Math.abs(this.depth - target.depth) < 10 && Math.abs(this.x - target.x) < 18) {
                this.cargo = target;
                this.phase = 'hauling';
            }
            return false;
        }

        const distance = Math.min(this.depth, Math.max(265, this.cargo!.depth / 2.5) * dt);
        this.x += (WIDTH / 2 - this.x) * (distance / this.depth);
        this.depth -= distance;
        if (this.depth > 0) return false;

        const { entry, depth } = this.cargo!;
        const metres = Math.floor(depth / METRE);
        const value = entry.base + metres * 2;
        log.coins += value;
        log.best = Math.max(log.best, metres);
        log.caught[entry.id] = (log.caught[entry.id] || 0) + 1;
        this.lastCatch = entry.name + '  +' + value;
        this.phase = 'ready';
        this.cargo = null;
        this.x = this.aim = WIDTH / 2;
        this.seed = Math.floor(Math.random() * 2147483647);
        return true;
    }
}
