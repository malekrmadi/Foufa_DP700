// Messages d'encouragement, jamais deux fois le même d'affilée.
import { PERSONAL } from '../config/personal.js';

const CORRECT = [
  'Bravo {n} ! 🎉',
  'Exactement ça, {n} ✨',
  'Parfait ! Tu maîtrises 💪',
  'Yes ! Une de plus dans la poche 🙌',
  'Impeccable, {n} 👏',
  'Tu vois que tu sais ! 😎',
  'Réponse d\'experte certifiée 🏅',
  'Trop forte {n} 🔥',
  'Nickel ! Microsoft n\'a qu\'à bien se tenir 😄',
  'C\'est ça ! Ton cerveau carbure aujourd\'hui ⚡',
  'Bien joué ! Le 25, celle-là elle est pour toi 💜',
  'Pile poil 🎯',
  'Juste ! Tu peux être fière de toi, {n}',
  'Magnifique 🌟',
  'Tu as l\'œil, rien ne t\'échappe 👀',
  'Correct ! Une vraie Data Engineer 👩‍💻',
];

const WRONG = [
  'Pas grave {n} 💜 Lis bien l\'explication : maintenant tu vas t\'en souvenir.',
  'Raté, mais c\'est comme ça qu\'on apprend. Celle-là, tu ne la rateras plus le 25 😉',
  'Oups ! Pas de panique : chaque erreur ici, c\'est une erreur en moins à l\'examen.',
  'Ce n\'est pas grave du tout. Regarde le « À retenir », il est fait pour toi.',
  'Mieux vaut se tromper aujourd\'hui que le 25 ! 💪',
  'Presque ! Le piège était bien caché. Maintenant tu le connais 🕵️‍♀️',
  'Hop, direction le carnet d\'erreurs : on la reverra et tu l\'auras 💜',
  'Tranquille {n}, même les meilleurs se trompent. L\'important, c\'est de comprendre pourquoi.',
  'C\'est noté dans ta tête maintenant 🧠 Tu vas t\'en rappeler, promis.',
  'Respire, lis la justification, et on passe à la suivante. Tu gères 💜',
  'Erreur utile ! C\'est exactement le genre de piège que Microsoft adore.',
  'Pas cette fois, mais la prochaine sera la bonne 🍀',
];

const STREAK = {
  3: '3 bonnes réponses d\'affilée ! Tu es lancée {n} 🚀',
  5: '5 d\'affilée ! Rien ne t\'arrête 🔥🔥',
  8: '8 sans faute ! C\'est du niveau certification ça 🏆',
  12: '12 d\'affilée ?! {n}, tu es incroyable 👑',
  20: '20 de suite… Microsoft devrait t\'embaucher 😍',
};

const GREETING = [
  'Bonjour {n} ☀️ Prête pour une petite session ?',
  'Coucou {n} 💜 On avance un peu aujourd\'hui ?',
  'Hello {n} ! Chaque petite session compte.',
  'Salut la future Fabric Data Engineer 👩‍💻',
  '{n}, tu es sur la bonne voie. On continue ?',
];

export function endMessage(pct) {
  const n = who();
  if (pct >= 0.9) return `Score exceptionnel, ${n} ! Tu es plus que prête 👑`;
  if (pct >= 0.8) return `Excellent ${n} ! C'est un niveau de réussite à l'examen 🏆`;
  if (pct >= 0.7) return `Très bien ! Tu es au-dessus de la barre des 700. On consolide et c'est gagné 💪`;
  if (pct >= 0.5) return `Bonne base, ${n} ! Les erreurs sont dans ton carnet : on les transforme en points 💜`;
  return `Ce n'est que le début, ${n}. Chaque erreur d'aujourd'hui, c'est un point gagné le 25. On y va pas à pas 💜`;
}

function who() {
  return Math.random() < 0.75 ? PERSONAL.nickname : PERSONAL.name;
}

const last = {};
function pick(list, key) {
  let i;
  do { i = Math.floor(Math.random() * list.length); } while (list.length > 1 && i === last[key]);
  last[key] = i;
  return list[i].replaceAll('{n}', who());
}

export const cheer = {
  correct: () => pick(CORRECT, 'c'),
  wrong: () => pick(WRONG, 'w'),
  greeting: () => pick(GREETING, 'g'),
  streak: (count) => (STREAK[count] ? STREAK[count].replaceAll('{n}', who()) : null),
};
