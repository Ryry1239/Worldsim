"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.makeName = exports.SURNAMES = exports.FEMALE = exports.MALE = void 0;
// Keep small & expandable. Add cultures later.
exports.MALE = ['Kael', 'Dorran', 'Alric', 'Bran', 'Eamon', 'Tor', 'Joric', 'Rurik'];
exports.FEMALE = ['Brynna', 'Mira', 'Anwen', 'Sera', 'Lysa', 'Talia', 'Rheda', 'Kara'];
exports.SURNAMES = ['Greenbrook', 'Rivers', 'Oakhand', 'Wolfe', 'Stone', 'Miller', 'Tanner', 'Cooper'];
function makeName(sex, pick) {
    const first = sex === 'M' ? pick(exports.MALE) : pick(exports.FEMALE);
    const last = pick(exports.SURNAMES);
    return `${first} ${last}`;
}
exports.makeName = makeName;
