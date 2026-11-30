import { Color, Graphics } from 'cc';
import { CATALOG, Dive, Entry, SURFACE, WIDTH } from './Dive';

export const LOGBOOK_ROW_TOP = 151;
export const LOGBOOK_ROW_HEIGHT = 49;

const ink = '#102638';
const paper = '#fff1cf';
const brass = '#edb668';
const colors = new Map<string, Color>();

// The dot is transparent. Each character is a square texel in the game world.
const sprites: Record<Entry['id'] | 'skiff', string[]> = {
    sardine: [
        '.......ii.......', '.i...iaaaiii....', '.ai.iaabaaaaii..',
        '.aaiabbaaawiai..', '.ai.iaaaabbbbi..', '.i...iiibbiii...', '........ii......',
    ],
    clownfish: [
        '......iii.......', '.i..iaawiaiii...', '.aiiaawwaawwai..', '.aaaiawwaawwawi.',
        '.aiiaawwaawwaai.', '.i..iiawiaaaii..', '.......iiiii....',
    ],
    mackerel: [
        '........ii........', '.i....iiaaiii.....', '.ai.iiaiaiaaaiii..',
        '..iaiaaiaiaaawai..', '.ai.iawwwwwwaaii..', '.i...iiibbiiii....', '.........ii.......',
    ],
    bonito: [
        '........i.........', '.i.....iaiii......', '.ai..iiaaaaaiii...',
        '..iaiiaaaaaaawai..', '.aaiiaiaiaiaaaiii.', '.i...iabbwwaaiii..', '......iiiiiii.....',
    ],
    barracuda: [
        '..........ii..........', '.i....iiiiaaiiiii.....', '.ai.iiababaabaaawiiii.',
        '..iaiaabababaaabaaaii.', '.ai..iiiaawwwwwiiii...', '.i......iiiiiii.......',
    ],
    squid: [
        '......ii....', '....iaaai...', '...iaabaai..', '..iaabbaai..', '.iaaaaaaaai.',
        '.iawwaawwai.', '..iaaaaaai..', '...iaiiai...', '..ia.i.iai..', '..i.....ii..',
    ],
    pearl: [
        '......ww....', '.....wbbwi..', '.....wbawi..', '..ai..iii.ia', '.aabiaaaiabi',
        '.iaabaabaab.', '..iaaaaaai..', '....iiiii...',
    ],
    chest: [
        '...iiiiiiiiii...', '..iaaabbbbaabi..', '.iaaaabbbbaaaai.', '.ibbbbbbbbbbbbi.',
        '.ibaaaiwwiaaabi.', '.ibaaaibbiaaabi.', '..iiiiiiiiiiii..',
    ],
    skiff: [
        '............iii................', '...........ibbbbi..............',
        '..........ibbbbbi..............', '...........iwwii...............',
        '...........iawwi...............', '..........iaaaai.......iii.....',
        '..........iaaaaii.....ibbi.....', '..iiiiiiiiiiiiiiiiiiiiiiiiiii..',
        '...ibbbbbbbbbbbbbbbbbbbbbbbi...', '....iaaaaaaaaaaaaaaaaaaaaai....',
        '......iaaaiiiiiiiiaaaaaai......', '........iiiiiiiiiiiiiii........',
    ],
};

export class PixelSea {
    constructor(private g: Graphics) {}

    rect(x: number, y: number, w: number, h: number, hex: string) {
        let c = colors.get(hex);
        if (!c) { c = new Color().fromHEX(hex); colors.set(hex, c); }
        this.g.fillColor = c;
        this.g.rect(Math.round(x) - WIDTH / 2, 320 - Math.round(y) - h, w, h);
        this.g.fill();
    }

    private sprite(key: keyof typeof sprites, x: number, y: number, scale: number, facing: number, body: string, trim: string) {
        const rows = sprites[key];
        const palette: Record<string, string> = { i: ink, w: paper, a: body, b: trim };
        const left = x - rows[0].length * scale / 2;
        rows.forEach((line, j) => {
            for (let start = 0; start < line.length;) {
                const ch = line[start];
                let end = start + 1;
                while (line[end] === ch) end++;
                if (ch !== '.') {
                    const col = facing > 0 ? start : line.length - end;
                    this.rect(left + col * scale, y + (j - rows.length / 2) * scale, (end - start) * scale, scale, palette[ch]);
                }
                start = end;
            }
        });
    }

    specimen(entry: Entry, x: number, y: number, facing = 1) {
        const trim = entry.id === 'chest' ? '#8f5e46' : entry.id === 'pearl' ? '#c195a8' : '#ffe3b1';
        this.sprite(entry.id, x, y, 2, facing, entry.color, trim);
    }

    private coast(scroll: number, t: number) {
        const sea = SURFACE - scroll;
        this.rect(0, 0, 360, 640, '#103952');
        if (sea > 0) {
            this.rect(0, 0, 360, sea, '#eca489');
            this.rect(0, sea - 58, 360, 58, '#f6c399');
            this.rect(0, sea - 24, 360, 24, '#ffdaaa');
            // A stepped disc, partially below the horizon.
            for (const [i, w] of [14, 24, 30, 34, 34, 34, 30].entries()) {
                this.rect(275 - w / 2, sea - 40 + i * 5, w, 5, '#fff2bd');
            }
            for (let i = 0; i < 8; i++) {
                const x = (i * 83 + 9) % 360;
                const y = sea - 35 - (i * 19 % 39);
                this.rect(x, y, 15 + i % 3 * 7, 3, '#ffdcc1');
            }
            for (let i = 0; i < 46; i++) {
                const h = Math.round(5 + 8 * Math.sin(i * .22) + 4 * Math.cos(i * .41));
                if (h > 0) this.rect(i * 8, sea - h, 8, h, '#9a9192');
            }
            this.rect(35, sea - 23, 6, 18, '#ae726d');
            this.rect(34, sea - 25, 8, 4, '#695e6b');
            this.rect(36, sea - 22, 4, 3, '#ffeabd');
        }
        const bands = ['#388d99', '#307e91', '#286e85', '#235e78', '#1c516c', '#174660', '#133b54'];
        bands.forEach((hex, i) => this.rect(0, sea + i * 74, 360, 74, hex));
        const first = Math.max(0, Math.floor((scroll - SURFACE) / 22));
        for (let i = first; i < first + 32; i++) {
            const y = sea + i * 22;
            const x = (i * 137 + 73) % 346;
            this.rect(x, y + 8, 8 + i % 4 * 3, 2, '#408092');
            this.rect((x + 117) % 346, y + 15, 2, 3, '#5a96a0');
            const width = 4 + Math.round((1 + Math.sin(i * .53)) * 5);
            this.rect(i % 8 < 4 ? 0 : WIDTH - width, y, width, 22, '#17485d');
        }
        if (sea > -10) {
            this.rect(0, sea, 360, 3, '#a4d3bf');
            for (let i = 0; i < 14; i++) this.rect((i * 29 + Math.floor(t * 5)) % 360, sea + 4 + (i % 3) * 3, 12, 2, '#69aead');
            this.sprite('skiff', 154, sea - 14 + Math.round(Math.sin(t * 2)), 3, 1, '#b56850', '#e7ac6d');
        }
    }

    paint(d: Dive, book: boolean) {
        this.g.clear();
        this.coast(d.scroll, d.time);
        for (const target of d.visible()) {
            this.specimen(target.entry, target.x, SURFACE + target.depth - d.scroll, target.facing);
        }

        const y = SURFACE + d.depth - d.scroll;
        const top = Math.max(0, SURFACE - d.scroll - 11);
        // Clip the line to the viewport even on very deep dives.
        const ratio = (y - top) / (d.depth + 11);
        const topX = d.x + (WIDTH / 2 - d.x) * ratio;
        this.g.strokeColor = Color.fromHEX(new Color(), '#f4deac');
        this.g.lineWidth = 1.5;
        this.g.moveTo(topX - 180, 320 - top);
        this.g.lineTo(d.x - 180, 320 - y);
        this.g.stroke();
        this.rect(d.x - 1, y - 1, 3, 9, brass);
        this.rect(d.x - 5, y + 6, 7, 3, brass);
        this.rect(d.x - 6, y + 2, 3, 5, paper);
        if (d.cargo) this.specimen(d.cargo.entry, d.x, y + 10, d.cargo.facing);

        this.rect(0, 0, 360, 71, ink);
        this.rect(0, 70, 360, 2, brass);
        this.rect(194, 16, 1, 38, '#405463');
        this.rect(272, 16, 1, 38, '#405463');
        this.rect(0, 550, 360, 90, ink);
        this.rect(0, 550, 360, 2, '#55888b');
        this.rect(15, 588, 230, 40, d.phase === 'ready' ? '#f6c078' : '#284a5b');
        this.rect(251, 588, 94, 40, '#345764');
        if (book) {
            this.rect(0, 72, 360, 478, '#19374a');
            this.rect(16, 91, 6, 24, brass);
            for (let i = 0; i < CATALOG.length; i++) {
                this.rect(16, LOGBOOK_ROW_TOP + i * LOGBOOK_ROW_HEIGHT, 328, LOGBOOK_ROW_HEIGHT - 5,
                    i % 2 ? '#264657' : '#234151');
            }
        }
    }
}
