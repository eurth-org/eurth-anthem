// Batch 12: rhyme mates, and more for rivers and revolution.
//
// Asking for another line ("write this line again") only works when the bank has a second line
// that plays the same part, in the same line shape, on the same rhyme. Where it had one, the
// line came back unchanged. Counting showed where: about a hundred plain lines stood alone on
// their rhyme, and so did four in ten of the themed lines, since a themed line can only be
// replaced by a plain line or by another of its own theme.
//
// So most of this batch is plain lines, each written for one such spot: one part, one line
// shape, one rhyme sound. A plain line there frees every themed line that shares the spot, which
// is why they are plain. They are grouped below by what they free.
//
// Then rivers and revolution, the two themes with the fewest lines of their own.
//
// Original writing for Anthem. Nothing here is quoted or adapted from a real anthem, hymn or song.
// How a batch is written is explained in types.ts.

import type { BatchSource } from './types.ts';

export const mates: BatchSource = {
  id: 'mates',
  title: 'Rhyme mates, rivers and revolution',
  reviewed: false,

  classes: {},

  templates: [
    // ================================================================== a mate for a plain line
    // Each of these shares its part, its shape and its rhyme with one plain line that had no other.

    // ------------------------------------------------------------------ eight syllables, strong first
    'call T8 | Bless the future we are making',
    'call T8 | Stand, whatever be the weather',

    // ------------------------------------------------------------------ seven syllables, strong first
    'address T7 | Land we love from year to year >land',
    'address T7 | Land of hill and field and shore >land',
    'address T7 | Land of hearth and window light >land',
    'address T7 | Land where golden harvests grow >land',
    'address T7 | Land where free and equal stand >land',
    'address T7 | Land that calms our doubts and fears >land',

    'state T7 | Safe the land where children sleep',
    'state T7 | Deep the roots and holding fast',
    'state T7 | Slow the seasons come and go',

    'call T7 | Sing it out and sing it clear',
    'call T7 | Pass the cup of welcome round',
    'call T7 | Tell the children what we know',
    'call T7 | Tend the hearth and tend the flame',
    'call T7 | Make the bond between us last',
    'call T7 | Give the hand and give the heart',

    'lead T7 | From the first until the last',
    'lead T7 | Where the hawk and eagle fly',
    'lead T7 | Where the road begins to bend',
    'lead T7 | Though the winter winds may blow',
    'lead T7 | Though the nights be long and cold',
    'lead T7 | Through the long and patient years',
    'lead T7 | On the steep and stony way',
    'lead T7 | When the day is nearly done',
    'lead T7 | With a glad and rising song',

    'contCall T7 | For the stranger and the friend',
    'contCall T7 | Till the last of us is home',

    // ------------------------------------------------------------------ eight syllables, weak first
    'address I8 | O land where all our hopes have grown >land',

    'state I8 | We tend the good and patient earth',
    'state I8 | We set our course by one bright star',
    'state I8 | We built these walls of oak and stone',

    'call I8 | Keep faith with all that we have won',

    'lead I8 | In spite of doubts, in spite of fears',
    'lead I8 | Although the road be long and steep',

    'cont I8 | And every window holds a light',
    'cont I8 | And plenty rises from the earth',
    'cont I8 | And here the roots of home have grown',
    'cont I8 | And where we plant, the orchards grow',
    'cont I8 | And home is where the journeys start',

    'contCall I8 | And let the hills and valleys ring',
    'contCall I8 | Wherever those we love may roam',

    'close I8 | Beneath the same unfailing star',

    // ------------------------------------------------------------------ six syllables, weak first
    'state I6 | Our hearts are homeward bound',
    'state I6 | We each shall do our part',
    'state I6 | The bells of morning ring',

    'call I6 | Let every quarrel cease',
    'call I6 | Be steady, hand and heart',

    'cont I6 | And all our rivers run',
    'cont I6 | And onward still we go',
    'cont I6 | Along the homeward way',
    'cont I6 | And all the children sing',
    'cont I6 | Through all the turning years',

    'contCall I6 | Till all our hearts are one',
    'contCall I6 | And lift the banner high',
    'contCall I6 | Till all are safely home',
    'contCall I6 | Through frost and falling snow',
    'contCall I6 | And banish idle fears',
    'contCall I6 | Till want and sorrow cease',
    'contCall I6 | Till all the lost are found',

    'close I6 | Through all our days and years',
    'close I6 | And all we have is thine &thee',

    // ================================================================== a mate for themed lines
    // Each of these shares its part, its shape and its rhyme with two or more themed lines that
    // had no plain line beside them: a line about the harbour lantern and one about candles for
    // the dead, say, that both end on "burning".

    // ------------------------------------------------------------------ eight syllables, strong first
    'address T8 | Land that holds us all together >land',
    'address T8 | Land that gives the stranger greeting >land',
    'address T8 | Land we hold in faithful keeping >land',

    'state T8 | Homeward now the roads are turning',
    'state T8 | Side by side we live as neighbours',
    'state T8 | Friend and stranger here are meeting',
    'state T8 | Now at last the dark is lifting',
    'state T8 | Still we look about in wonder',
    'state T8 | Not a promise have we broken',

    'call T8 | Lend a hand to every neighbour',
    'call T8 | Greet the ones who are returning',
    'call T8 | Do the good that we are able',
    'call T8 | Count the joy that lies in giving',

    'lead T8 | While the year is slowly turning',
    'lead T8 | Though the sky be loud with thunder',
    'lead T8 | Where the country road is bending',
    'lead T8 | Where the country lanes are meeting',
    'lead T8 | For the coming generation',

    // ------------------------------------------------------------------ seven syllables, strong first
    'address T7 | Land of sunshine and of rain >land',
    'address T7 | Land beneath a kindly sky >land',
    'address T7 | Land that takes the stranger in >land',
    'address T7 | Land that lights us on our way >land',
    'address T7 | Land where sun and starlight shine >land',

    'state T7 | Here the many live as one',
    'state T7 | By our works shall we be known',
    'state T7 | Brave the hearts that went ahead',
    'state T7 | Here the folk are plain and kind',
    'state T7 | Here is all our hands have made',
    'state T7 | Help is here for those in need',
    'state T7 | Glad the day that we were born',

    'call T7 | Call the scattered children home',
    'call T7 | Leave no child of ours behind',
    'call T7 | Let the morning bells be rung',
    'call T7 | Go with hope and look ahead',
    'call T7 | Greet the days that are to come',

    'lead T7 | In the cool of evening shade',
    'lead T7 | Where the stars of evening shine',
    'lead T7 | Far as any eye can see',
    'lead T7 | Though the snow be drifted deep',
    'lead T7 | When the rain is on the eaves',
    'lead T7 | Where the fields are fresh and green',

    'cont T7 | And the evening air is still',
    'cont T7 | And the day is bright and clear',
    'cont T7 | And the land is still our own',
    'cont T7 | And the children learn the name',

    'contCall T7 | Till the seeds we set have grown',
    'contCall T7 | Till the scattered all are found',
    'contCall T7 | While the wind of morning blows',

    'close T7 | Faithful then and faithful still',

    // ------------------------------------------------------------------ eight syllables, weak first
    'address I8 | O land of all we hope to be >land',
    'address I8 | O land beneath a kindly sky >land',
    'address I8 | O land of long and gentle light >land',
    'address I8 | O land of sun and gentle rain >land',
    'address I8 | O land we cherish night and day >land',
    'address I8 | O land where sun and starlight shine >land',

    'state I8 | The lark is singing in the sky',
    'state I8 | The children laugh, the children play',
    'state I8 | The air is sweet, the day is clear',
    'state I8 | The fields are fresh with summer rain',
    'state I8 | The door is open wide to all',
    'state I8 | The morning breaks, the valley rings',
    'state I8 | The seasons come, the seasons go',
    'state I8 | The work is light with many hands',

    'call I8 | Look up, look up, the sun is high',
    'call I8 | Take heart, and face the road ahead',

    'lead I8 | Wherever friends and neighbours meet',
    'lead I8 | As surely as the night gives way',
    'lead I8 | Before the setting of the sun',
    'lead I8 | Wherever winds of morning blow',
    'lead I8 | In summer sun and autumn rain',
    'lead I8 | Wherever willing hands are found',
    'lead I8 | However long, however hard',
    'lead I8 | By all the promises we made',

    'cont I8 | And all remember whence we came',
    'cont I8 | And every heart is in the song',
    'cont I8 | And all our hopes are born anew',
    'cont I8 | And there are better days ahead',
    'cont I8 | And swallows nest beneath the eaves',

    'contCall I8 | Until the stars have left the sky',

    'close I8 | A welcome and a place for all',

    // ------------------------------------------------------------------ six syllables, weak first
    'state I6 | The night has passed away',
    'state I6 | The land belongs to all',
    'state I6 | The ones we love are near',
    'state I6 | Our deeds shall be our word',

    'call I6 | Let no one stand alone',

    'cont I6 | And every star shall shine',
    'cont I6 | As in the days before',
    'cont I6 | As all the years have shown',
    'cont I6 | And welcome waits for all',
    'cont I6 | Through wind and driving rain',

    'contCall I6 | With arms held open wide',

    'close I6 | In sunshine and in rain',
    'close I6 | With room enough for all',

    // ================================================================== and a second, so none stands alone
    // One plain line beside the themed ones would itself have had no plain line to change places
    // with. So each of those spots gets a second, ending on another word of the same rhyme.

    // ------------------------------------------------------------------ eight syllables, strong first
    'address T8 | Land where friend and friend are meeting >land',
    'address T8 | Land we love in any weather >land',
    'address T8 | Land that guards us in our sleeping >land',

    'state T8 | Warm the hand and warm the greeting',
    'state T8 | Far away has rolled the thunder',
    'state T8 | Great and small, we share our labours',
    'state T8 | In the hearth the fire is burning',
    'state T8 | Light and shade are ever shifting',
    'state T8 | Plain the truth that we have spoken',

    'call T8 | Honour every honest labour',
    'call T8 | Keep the lamp of welcome burning',
    'call T8 | Set a place at every table',
    'call T8 | Sing for joy among the living',

    'lead T8 | When the dawn has given greeting',
    'lead T8 | Since the day of our foundation',
    'lead T8 | In a story never ending',
    'lead T8 | Where the children gaze in wonder',
    'lead T8 | Till the day of our returning',

    // ------------------------------------------------------------------ seven syllables, strong first
    'address T7 | Land where all our hopes begin >land',
    'address T7 | Land of meadow, oak and pine >land',
    'address T7 | Land of meadow, hill and plain >land',
    'address T7 | Land where hopes and hearts are high >land',
    'address T7 | Land we love by night and day >land',

    'state T7 | What we planted, we have grown',
    'state T7 | One in purpose, heart and mind',
    'state T7 | Word is matched by honest deed',
    'state T7 | Well the work has been begun',
    'state T7 | None of us shall be afraid',
    'state T7 | Broad the fields where all are fed',
    'state T7 | Green and tall the summer corn',

    'call T7 | Keep the ones we love in mind',
    'call T7 | Make of every house a home',
    'call T7 | Welcome all the years to come',
    'call T7 | Share the table, break the bread',
    'call T7 | Teach the songs to old and young',

    'lead T7 | Where the evening shadows fade',
    'lead T7 | Where the winds are blowing free',
    'lead T7 | In the shade of oak and pine',
    'lead T7 | Though the path be rough and steep',
    'lead T7 | When the autumn turns the leaves',
    'lead T7 | Though the end be yet unseen',

    'cont T7 | And the hearth has kept its flame',
    'cont T7 | And the walls are firm as stone',
    'cont T7 | And the spring is drawing near',
    'cont T7 | And the sun is on the hill',

    'contCall T7 | On foundations made of stone',
    'contCall T7 | Over all the country round',
    'contCall T7 | While the hearth of evening glows',

    'close T7 | One in heart and one in will',

    // ------------------------------------------------------------------ eight syllables, weak first
    'address I8 | O land of oak and climbing vine >land',
    'address I8 | O land of meadow, hill and tree >land',
    'address I8 | O land where hopes and hearts are high >land',
    'address I8 | O land we love by day and night >land',
    'address I8 | O land of meadow, hill and plain >land',
    'address I8 | O land that lights us on our way >land',

    'state I8 | The road is long, the hopes are high',
    'state I8 | We know the road, we know the way',
    'state I8 | We tend the fields, we watch them grow',
    'state I8 | We greet with joy the coming year',
    'state I8 | The road runs straight across the plain',
    'state I8 | We answer when our neighbours call',
    'state I8 | The evening falls, the whole land sings',
    'state I8 | The house we built together stands',

    'call I8 | Sing out, and let the hills reply',
    'call I8 | Come, sit with us and break the bread',

    'lead I8 | Until the longest day is done',
    'lead I8 | On every yard of native ground',
    'lead I8 | From country lane to city street',
    'lead I8 | From break of dawn to close of day',
    'lead I8 | From mountain peak to open plain',
    'lead I8 | In orchard light and forest shade',
    'lead I8 | As far as any road may go',
    'lead I8 | From city square to farm and yard',

    'cont I8 | And year by year it stays the same',
    'cont I8 | And here is where our hearts belong',
    'cont I8 | And every word we gave was true',
    'cont I8 | And none goes hungry to their bed',
    'cont I8 | And autumn gilds the falling leaves',

    'contCall I8 | And let the mountain winds reply',

    'close I8 | The same for great, the same for small',

    // ------------------------------------------------------------------ six syllables, weak first
    'state I6 | The morning sky is clear',
    'state I6 | We welcome great and small',
    'state I6 | Our hopes are here to stay',
    'state I6 | Our voices shall be heard',

    'call I6 | Now reap what we have sown',

    'cont I6 | From mountain top to shore',
    'cont I6 | By elm and oak and pine',
    'cont I6 | And all that we have grown',
    'cont I6 | From hill to open plain',
    'cont I6 | In cottage and in hall',

    'contCall I6 | And walking side by side',

    'close I6 | And here we shall remain',
    'close I6 | Whatever may befall',

    // ================================================================== a third word for a rhyme
    // Where two lines shared a spot but ended on the same word, or on the word their partner
    // most often takes, a re-roll still came back unchanged. These end on a third.
    'call T8 | Walk the hills among the heather',
    'call T8 | Mark the year in all its turning',
    'call T8 | Share the gifts the year is bringing',
    'call T8 | Tend the seed that we are sowing',
    'call T8 | Watch the green of springtime growing',
    'lead T8 | Where the hill and sky are blending',
    'lead T8 | In the joy of celebration',

    'state T7 | Bright on us the morning sun',
    'state T7 | Open stands the welcome door',
    'call T7 | Raise your eyes to open skies',
    'lead T7 | When the race is fairly run',
    'cont T7 | And the plough has turned the loam',
    'cont T7 | And we honour whence we came',
    'contCall T7 | Far and wide though we may roam',
    'close T7 | Each of us to play a part',

    'state I8 | Our doors are wide, our trees are tall',
    'call I8 | Let every banner greet the sky',
    'lead I8 | From mountain wall to river strand',
    'cont I8 | And all the summer days are long',

    'call I6 | Be each to each a friend',
    'call I6 | Look up, the sun is high',
    'call I6 | Let all our joys increase',
    'cont I6 | And here we mean to stay',
    'contCall I6 | Until the race is won',
    'contCall I6 | And greet the rising sun',
    'close I6 | And each to play a part',
    'close I6 | A new and hopeful start',
    'close I6 | The great beside the small',

    // ================================================================== rivers
    'address T8 | Land of streams that run together #rivers >land',
    'state T8 | Through the reeds the stream is turning #rivers',
    'state T8 | Brook and river run together #rivers',
    'call T8 | Hear the running water singing #rivers',
    'lead T8 | Where the river reeds are bending #rivers',
    'lead T8 | Where the streams of spring are meeting #rivers',

    'state T7 | Stream by stream the rivers grow #rivers',
    'state T7 | Rain has filled the river wide #rivers',
    'call T7 | Cross the bridge and lend a hand #rivers',
    'lead T7 | From the hillside spring to sea #rivers',
    'lead T7 | Where the ferry meets the shore #rivers',
    'cont T7 | And the pools are deep and still #rivers',
    'contCall T7 | While the river seeks the sea #rivers',
    'close T7 | Rivers running to the sea #rivers',
    'close T7 | Bank to bank, a single land #rivers',

    'address I8 | O land of lake and summer rain #rivers >land',
    'state I8 | The ferry crosses, shore to shore #rivers',
    'call I8 | Flow on, flow on, through field and town #rivers',
    'lead I8 | From highland spring to open sea #rivers',
    'cont I8 | And willows lean where waters go #rivers',
    'contCall I8 | As long as rivers seek the sea #rivers',
    'close I8 | And every stream shall find its way #rivers',

    'state I6 | The stream runs clear and cold #rivers',
    'state I6 | The bridges join the land #rivers',
    'call I6 | Flow on from hill to sea #rivers',
    'cont I6 | Where reeds and willows grow #rivers',
    'contCall I6 | From mountain spring to sea #rivers',
    'close I6 | Like rivers to the sea #rivers',

    // ================================================================== revolution
    'address T8 | Land a people built together #revolution >land',
    'state T8 | Every street has learned the story #revolution',
    'state T8 | Now the square is filled with singing #revolution',
    'call T8 | Guard the world that we are making #revolution',
    'lead T8 | Since the night we stood together #revolution',

    'state T7 | We have turned the world around #revolution',
    'call T7 | Keep the pledge the people made #revolution',
    'lead T7 | From the square and from the street #revolution',
    'cont T7 | And the bells rang clear and true #revolution',
    'contCall T7 | Till the last of us is free #revolution',
    'close T7 | Never more to bend the knee #revolution',

    'state I8 | The square was full, the bells were loud #revolution',
    'call I8 | Hold fast the ground the people won #revolution',
    'lead I8 | Since first the people made their stand #revolution',
    'cont I8 | And every street took up the song #revolution',
    'contCall I8 | For every child, for every home #revolution',
    'close I8 | A world remade by heart and hand #revolution',

    'state I6 | The old walls fell away #revolution',
    'call I6 | Hold fast, and win the day #revolution',
    'cont I6 | From every street and square #revolution',
    'contCall I6 | Till every wrong is right #revolution',
    'close I6 | No more to bend the knee #revolution',
    'close I6 | By every willing hand #revolution',
  ],

  titles: ['Rivers to the Sea #rivers', 'The Morning We Rose #revolution'],
};
