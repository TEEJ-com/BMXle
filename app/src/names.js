// Swear words and slurs, spotted even with numbers or gaps in them. Short ones only count as a whole word (so SCUNTHORPE and NIGEL are fine).
const RUDE = ["fuck", "nigger", "nigga", "faggot", "cunt", "rapist", "pedo", "paedo", "hitler", "whore", "bitch", "wank", "kike", "tranny", "retard"], RUDE_WORD = ["shit", "fag", "rape", "coon", "slut", "dick", "cock", "pussy", "penis", "porn", "nazi", "spic", "chink", "gook", "abo", "paki"], RUDE_OK = /scunthorpe|torpedo|swank|retardant/g;
const rudeName = v => {
  const t = v.toLowerCase().replace(/[0@13457$!|]/g, c => ({ 0: "o", "@": "a", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", $: "s", "!": "i", "|": "i" })[c]);
  const j = t.replace(/[^a-z]/g, "").replace(RUDE_OK, ""), words = t.split(/[^a-z]+/);
  return RUDE.some(w => j.includes(w)) || RUDE_WORD.some(w => j === w || words.includes(w) || words.includes(w + "s"));
};
