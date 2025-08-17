// Keep small & expandable. Add cultures later.
export const MALE = ['Kael','Dorran','Alric','Bran','Eamon','Tor','Joric','Rurik'];
export const FEMALE = ['Brynna','Mira','Anwen','Sera','Lysa','Talia','Rheda','Kara'];
export const SURNAMES = ['Greenbrook','Rivers','Oakhand','Wolfe','Stone','Miller','Tanner','Cooper'];

export function makeName(sex: 'M'|'F', pick: <T>(a:T[])=>T) {
  const first = sex === 'M' ? pick(MALE) : pick(FEMALE);
  const last  = pick(SURNAMES);
  return `${first} ${last}`;
}