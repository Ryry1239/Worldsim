"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PRNG = void 0;
// xorshift128+ — fast, deterministic
class PRNG {
    constructor(seed) {
        let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
        for (let i = 0; i < seed.length; i++) {
            const k = seed.charCodeAt(i);
            h1 = (h2 ^ Math.imul(h1 ^ k, 597399067)) >>> 0;
            h2 = (h3 ^ Math.imul(h2 ^ k, 2869860233)) >>> 0;
            h3 = (h4 ^ Math.imul(h3 ^ k, 951274213)) >>> 0;
            h4 = (h1 ^ Math.imul(h4 ^ k, 2716044179)) >>> 0;
        }
        this.state = [h1, h2, h3, h4];
        for (let i = 0; i < 20; i++)
            this.next();
    }
    next() {
        let [x, y, z, w] = this.state;
        const t = x ^ (x << 11);
        x = y;
        y = z;
        z = w;
        w = (w ^ (w >>> 19) ^ (t ^ (t >>> 8))) >>> 0;
        this.state = [x, y, z, w];
        return (this.state[0] + this.state[3]) >>> 0;
    }
    float() { return this.next() / 0xffffffff; }
    int(min, max) { return Math.floor(this.float() * (max - min + 1)) + min; }
    pick(arr) { return arr[this.int(0, arr.length - 1)]; }
    chance(p) { return this.float() < p; }
}
exports.PRNG = PRNG;
