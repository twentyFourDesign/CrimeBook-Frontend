/**
 * Words that bring up SOS and 112 at once, before any answer and even with no connection.
 * Kept broad: showing the buttons when they aren't needed costs nothing, missing an emergency does.
 * Hausa, Yoruba and Igbo are matched without tone marks. Have a native speaker check them.
 */
const SIGNS = [
  // English
  /\bhelp\s*(me|us|now|please|!)|\b(please|pls|abeg|need|send)\b.{0,12}\bhelp\b|^\W*help\W*$/,
  /\b(emergency|sos|bleeding|unconscious|not breathing|can'?t breathe|overdose|dying)\b/,
  /\b(armed )?(robber|gunm[ae]n|kidnapper|bandit|attacker|intruder|burglar|cultist)s?\b.{0,30}\b(here|outside|inside|now|coming|in my|at my|in our|at our|my (house|street|area|door))\b/,
  /\b(being|getting|been|was|just got|just been|they|dem)\b.{0,15}\b(attack|rob|kidnap|abduct|shot|shoot|stab|beat|rap|follow|chas|tak|took)\w*/,
  /\b(following|chasing|attacking|beating|threatening|hitting|shooting|robbing|strangling)\b.{0,12}\b(me|us|him|her|them|my|someone|people)\b/,
  /\b(gun ?shots?|shooting|explosion|bomb)\b/,
  /\b(breaking|broke|forcing|trying to (get|break|come))\b.{0,10}\bin(to|side)?\b/,
  /\b(i am|i'?m|im|we are|we'?re|dey)\b.{0,10}\b(hiding|hide|trapped|in danger|scared for my life|not safe)\b/,
  /\b(he|she|they|someone|somebody|him|dem)\b.{0,20}\b(has|have|get|got|with|carry|hold)\b.{0,10}\b(gun|knife|machete|cutlass)\b/,
  /\bwith (a |an )?(gun|knife|machete|cutlass|weapon)s?\b/,
  /\b(kill|hurt|harm)\w*\b.{0,8}\b(me|us|myself|him|her|them)\b|\bsuicid\w*|\bend my life\b|\b(don'?t|do not) want to (live|be alive)\b/,
  // Nigerian Pidgin
  /\b(thief|tif|ole|robbers?|dem)\b.{0,15}\b(dey|don)\b/,
  // Hausa, Yoruba, Igbo: "help me", "save me"
  /\b(taimako|taimake|ku cece|cece ni)\b|\b(gba mi|e gba mi|ran mi lowo)\b|\b(nyere m|nyerem|zoputa m|zoputam)\b/,
];

export function looksLikeEmergency(text: string) {
  const plain = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[‘’]/g, "'").toLowerCase();
  return SIGNS.some((s) => s.test(plain));
}
