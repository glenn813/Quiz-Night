// =====================================================================
//  Christmas Quiz Night: all the questions live here.
//  Edit text, answers, points or timers, save, and redeploy.
//  points = the most a player can earn for a correct answer
//           (faster answers earn more, at least half).
//  time   = seconds players get to answer.
// =====================================================================
module.exports = {
  title: "Christmas Quiz Night",
  rounds: [
    {
      name: "Easy",
      title: "Christmas trivia",
      type: "mc",            // multiple choice
      points: 1000,
      time: 20,
      questions: [
        { q: "Counting Rudolph, how many reindeer pull Santa's sleigh?", options: ["7", "8", "9", "12"], answer: 2, fact: "Eight from the classic poem, plus Rudolph up front." },
        { q: "What colour are mistletoe berries?", options: ["White", "Red", "Green", "Purple"], answer: 0, fact: "European mistletoe has small, sticky white berries." },
        { q: "In “The Twelve Days of Christmas”, what arrives on the first day?", options: ["Two turtle doves", "Five gold rings", "A partridge in a pear tree", "Three French hens"], answer: 2 },
        { q: "Which country is credited with starting the Christmas tree tradition?", options: ["England", "Germany", "Norway", "USA"], answer: 1, fact: "Decorated trees took hold in Germany centuries ago and spread from there." },
        { q: "What is the name of the Grinch's loyal dog?", options: ["Buddy", "Rex", "Charlie", "Max"], answer: 3 },
        { q: "In Home Alone, where is Kevin's family flying to?", options: ["Paris", "London", "Rome", "Orlando"], answer: 0 },
        { q: "Which red-leaved plant is the classic Christmas flower?", options: ["Tulip", "Poinsettia", "Orchid", "Carnation"], answer: 1 },
        { q: "How many sides does a snowflake usually have?", options: ["4", "5", "6", "8"], answer: 2, fact: "Ice crystals grow in a six-sided, hexagonal pattern." },
        { q: "In the song, what is Frosty the Snowman's nose?", options: ["A carrot", "A lump of coal", "A pinecone", "A button"], answer: 3, fact: "Coal is for his eyes. The carrot comes from later versions." },
        { q: "What is the Filipino star-shaped Christmas lantern called?", options: ["Belen", "Parol", "Bibingka", "Simbang Gabi"], answer: 1, fact: "Belen is the nativity scene, bibingka a rice cake, and Simbang Gabi the dawn Masses." }
      ]
    },
    {
      name: "Moderate",
      title: "Memory game",
      type: "memory",        // boards are built from the photos you load on the host screen
      points: 2000,
      time: 20
    },
    {
      name: "Hard",
      title: "Word puzzles",
      type: "type",          // players type the answer; spelling counts
      points: 4000,
      time: 60,
      // "accept": every spelling that counts as right. Capitals, spaces,
      // hyphens, punctuation and a leading "the" are ignored automatically.
      questions: [
        { puzzle: '<span>egsg gges sgeg</span>', answer: "Scrambled eggs", accept: ["Scrambled egg"], example: true },
        { puzzle: '<span class="stk"><b>HEAD</b><b>HEELS</b></span>', answer: "Head over heels" },
        { puzzle: '<span class="box">JACK</span>', answer: "Jack-in-the-box" },
        { puzzle: 'ICE<sup>3</sup>', answer: "Ice cube" },
        { puzzle: '<span class="wht">CHRISTMAS</span>', answer: "White Christmas", accept: ["White Xmas"] },
        { puzzle: 'NIGHT&nbsp;&nbsp;CHRISTMAS', answer: "The Night Before Christmas", accept: ["Night before Xmas"] },
        { puzzle: '<span class="fall"><i>S</i><i>N</i><i>O</i><i>W</i></span>', answer: "Snowfall", accept: ["Falling snow"] },
        { puzzle: 'SANTA\'S <span class="tiny">helper</span>', answer: "Santa's little helper" },
        { puzzle: '<span class="stk"><b>MISTLETOE</b><b class="sm">kiss</b></span>', answer: "Kiss under the mistletoe", accept: ["Under the mistletoe"] },
        { puzzle: '<span class="tree"><b>C</b><b>HRI</b><b>STMAS</b><i></i></span>', answer: "Christmas tree", accept: ["Xmas tree"] },
        { puzzle: '<span class="dash">SNOW</span>', answer: "Dashing through the snow" }
      ]
    }
  ]
};
