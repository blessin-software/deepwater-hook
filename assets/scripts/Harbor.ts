import { _decorator, Color, Component, EventKeyboard, EventTouch, Graphics, input, Input,
    KeyCode, Label, Node, sys, UITransform, Vec3 } from 'cc';
import { CATALOG, Dive, readLog, WIDTH } from './Dive';
import { LOGBOOK_ROW_HEIGHT, LOGBOOK_ROW_TOP, PixelSea } from './PixelSea';

const { ccclass } = _decorator;
const SAVE_KEY = 'deepwater-hook.logbook.v1';
const ivory = '#fff1cf';
const gold = '#f5c17e';
const muted = '#a6c4c2';

@ccclass('Harbor')
export class Harbor extends Component {
    private dive = new Dive();
    private log = readLog(null);
    private book = false;
    private frame = 0;
    private root!: Node;
    private sea!: PixelSea;
    private texts = new Map<string, Label>();
    private keys = new Set<KeyCode>();
    private steeringTouch: number | null = null;

    onLoad() {
        try { this.log = readLog(sys.localStorage.getItem(SAVE_KEY)); } catch { /* Storage can be unavailable. */ }
        this.root = new Node('FishingGround');
        this.root.layer = this.node.layer;
        this.node.addChild(this.root);
        this.root.addComponent(UITransform).setContentSize(WIDTH, 640);
        this.sea = new PixelSea(this.root.addComponent(Graphics));
        this.root.on(Node.EventType.TOUCH_START, this.touchStart, this);
        this.root.on(Node.EventType.TOUCH_MOVE, this.touchMove, this);
        this.root.on(Node.EventType.TOUCH_END, this.touchEnd, this);
        this.root.on(Node.EventType.TOUCH_CANCEL, this.touchEnd, this);
        input.on(Input.EventType.KEY_DOWN, this.keyDown, this);
        input.on(Input.EventType.KEY_UP, this.keyUp, this);
        this.render();
    }

    onDestroy() {
        input.off(Input.EventType.KEY_DOWN, this.keyDown, this);
        input.off(Input.EventType.KEY_UP, this.keyUp, this);
    }

    private point(e: EventTouch) {
        const p = e.getUILocation();
        const local = this.root.getComponent(UITransform)!.convertToNodeSpaceAR(new Vec3(p.x, p.y, 0));
        return { x: local.x + 180, y: 320 - local.y };
    }

    private touchStart(e: EventTouch) {
        const { x, y } = this.point(e);
        if (y >= 588 && y <= 628 && x >= 251 && x <= 345) {
            this.book = !this.book;
            this.steeringTouch = null;
            this.keys.clear();
        } else if (!this.book && y >= 588 && y <= 628 && x >= 15 && x <= 245) {
            this.dive.cast();
        } else if (!this.book && y > 72 && y < 550 && this.dive.phase === 'sinking') {
            this.steeringTouch = e.getID() ?? null;
            this.steer(x);
        }
        this.render();
    }

    private touchMove(e: EventTouch) {
        if (!this.book && this.steeringTouch === e.getID()) this.steer(this.point(e).x);
    }

    private touchEnd(e: EventTouch) {
        if (this.steeringTouch === e.getID()) this.steeringTouch = null;
    }

    private steer(x: number) { this.dive.aim = Math.max(12, Math.min(WIDTH - 12, x)); }

    private keyDown(e: EventKeyboard) {
        if (this.book) return;
        this.keys.add(e.keyCode);
        if (e.keyCode === KeyCode.SPACE) this.dive.cast();
    }

    private keyUp(e: EventKeyboard) { this.keys.delete(e.keyCode); }

    update(dt: number) {
        const elapsed = Math.min(dt, 0.1);
        if (!this.book) {
            const dir = Number(this.keys.has(KeyCode.ARROW_RIGHT)) - Number(this.keys.has(KeyCode.ARROW_LEFT));
            if (dir && this.dive.phase === 'sinking') this.steer(this.dive.x + dir * 235 * elapsed);
            const steps = Math.max(1, Math.ceil(elapsed * 60));
            for (let i = 0; i < steps; i++) {
                if (this.dive.step(elapsed / steps, this.log)) {
                    try { sys.localStorage.setItem(SAVE_KEY, JSON.stringify(this.log)); } catch { /* Keep this session playable. */ }
                }
            }
            this.frame += elapsed;
            if (this.frame >= 1 / 30) { this.frame = 0; this.render(); }
        }
    }

    private label(key: string, value: string, x: number, y: number, size: number, hex = ivory, center = false) {
        let label = this.texts.get(key);
        if (!label) {
            const n = new Node(key);
            n.layer = this.root.layer;
            this.root.addChild(n);
            n.addComponent(UITransform).setAnchorPoint(center ? 0.5 : 0, 0.5);
            n.setPosition(x - 180, 320 - y);
            label = n.addComponent(Label);
            label.fontSize = size;
            label.lineHeight = size + 4;
            label.color = new Color().fromHEX(hex);
            this.texts.set(key, label);
        }
        label.node.active = true;
        if (label.string !== value) label.string = value;
    }

    private render() {
        const d = this.dive;
        this.sea.paint(d, this.book);
        this.label('title', '一钩见底', 15, 28, 24);
        this.label('record', '最深收获  ' + this.log.best + ' m', 17, 54, 11, muted);
        this.label('depthTitle', '当前深度', 231, 22, 11, muted, true);
        this.label('depth', d.metres + ' m', 231, 46, 17, ivory, true);
        this.label('coinTitle', '金币', 315, 22, 11, muted, true);
        this.label('coins', String(this.log.coins), 315, 46, 17, gold, true);
        let message = d.lastCatch || '避开浅水鱼群，寻找更深处的宝物';
        if (d.phase === 'sinking') message = '在海里左右拖动，控制钩子';
        if (d.phase === 'hauling') message = '正在收钩 · ' + d.cargo!.entry.name;
        this.label('hint', this.book ? '已发现  ' + CATALOG.filter(e => this.log.caught[e.id]).length + ' / ' + CATALOG.length : message,
            180, 570, 14, ivory, true);
        const action = d.phase === 'ready' ? '放  钩' : d.phase === 'sinking' ? '下潜中' : '收钩中';
        this.label('action', this.book ? '航行暂停' : action, 130, 608, 17, ivory, true);
        this.texts.get('action')!.color = new Color().fromHEX(d.phase === 'ready' ? '#203846' : ivory);
        this.label('book', this.book ? '返  回' : '图  鉴', 298, 608, 16, ivory, true);
        if (this.book) {
            this.label('log-title', '海洋图鉴', 31, 103, 22);
            this.label('log-subtitle', '捕获后解锁条目', 31, 132, 12, muted);
            CATALOG.forEach((entry, i) => {
                const count = this.log.caught[entry.id] || 0;
                const y = LOGBOOK_ROW_TOP + i * LOGBOOK_ROW_HEIGHT + (LOGBOOK_ROW_HEIGHT - 5) / 2;
                const range = 'max' in entry ? `${entry.min}–${entry.max} m` : `${entry.min} m 起`;
                if (count) this.sea.specimen(entry, 47, y);
                this.label('log-icon-' + i, count ? '' : '？', 47, y, 20, muted, true);
                this.label('log-name-' + i, count ? entry.name : '尚未发现', 79, y - 8, 16);
                this.label('log-range-' + i, `${entry.kind}  ·  ${range}`, 80, y + 11, 11, muted);
                this.label('log-count-' + i, '× ' + count, 299, y, 15, gold, true);
            });
        } else {
            this.texts.forEach((label, key) => { if (key.startsWith('log-')) label.node.active = false; });
        }
    }
}
