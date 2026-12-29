// คลังเพลงของเว็บ — เพิ่มเพลงใหม่ได้ที่นี่
// id: ตัวอังกฤษ/เลข/ขีดกลาง ห้ามซ้ำ   cat: thai | inter | kids | practice   key: คีย์เดิมของคอร์ดที่พิมพ์
// text: วางคอร์ดใน [ ] หน้าคำที่เปลี่ยนคอร์ด   บรรทัดที่ขึ้นต้นด้วย # คือชื่อท่อน
// ใส่เฉพาะเพลงที่หมดลิขสิทธิ์แล้ว เพลงพื้นบ้าน หรือเพลงที่ได้รับอนุญาต
const SONGS=[
{id:'lao-duang-duean',title:'ลาวดวงเดือน',artist:'กรมหมื่นพิไชยมหินทโรดม',cat:'thai',key:'C',arr:1,text:`# ท่อน 1
[C]โอ้ละหนอ [Am]ดวงเดือน[C]เอย
[F]พี่มาเว้า[C]รักเจ้า[G]สาวคำ[C]ดวง
[C]โอ้ดึกแล้วหนอ [Am]พี่ขอลา[G]ล่วง
[F]อกพี่เป็น[C]ห่วง รักเจ้า[G]ดวงเดือน[C]เอย

# ท่อน 2
[C]ขอลาแล้ว [Am]เจ้าแก้วโก[C]สุม
[F]พี่นี้รัก[C]เจ้าหนอ [G]ขวัญตา[C]เรียม
[Am]จะหาไหนมา[G]เทียม
[F]โอ้เจ้า[G]ดวงเดือน[C]เอย

# ท่อน 3
[C]หอมกลิ่นเกสร [Am]เกสรดอก[C]ไม้
[F]หอมกลิ่นคล้าย[C]คล้ายเจ้า[G]สูเรียม[C]เอย
[C]หอมกลิ่นกรุ่นครัน [Am]หอมนั้นยังบ่[G]เลย
[F]เนื้อหอม[C]ทรามเชย [G]เอ๋ยเราละ[C]หนอ`},
{id:'chan-chao-kha',title:'จันทร์เจ้าขา',artist:'เพลงกล่อมเด็กพื้นบ้าน',cat:'kids',key:'G',arr:1,text:`[G]จันทร์เจ้าขา [C]ขอข้าวขอ[G]แกง
[G]ขอแหวนทองแดง [D]ผูกมือน้อง[G]ข้า
[G]ขอช้างขอม้า [C]ให้น้องข้า[G]ขี่
[G]ขอเก้าอี้ [D]ให้น้องข้า[G]นั่ง
[G]ขอเตียงตั่ง [C]ให้น้องข้า[G]นอน
[G]ขอละคร [D]ให้น้องข้า[G]ดู
[G]ขอยายชู [C]เลี้ยงน้องข้า[G]เถิด
[G]ขอยายเกิด [D]เลี้ยงตัวข้า[G]เอง`},
{id:'yok-yek',title:'โยกเยก',artist:'เพลงร้องเล่นพื้นบ้าน',cat:'kids',key:'C',arr:1,text:`[C]โยกเยกเอย [F]น้ำท่วม[C]เมฆ
[C]กระต่ายลอย[G]คอ
[C]หมาหางงอ [G]กอดคอโยก[C]เยก`},
{id:'ri-ri-khao-san',title:'รีรีข้าวสาร',artist:'เพลงร้องเล่นพื้นบ้าน',cat:'kids',key:'D',arr:1,text:`[D]รีรีข้าวสาร [A]สองทะนานข้าว[D]เปลือก
[D]เลือกท้องใบลาน [A]เก็บเบี้ยใต้ถุน[D]ร้าน
[G]คดข้าวใส่[D]จาน [A]พานเอาคนข้างหลัง[D]ไว้`},
{id:'mon-son-pha',title:'มอญซ่อนผ้า',artist:'เพลงร้องเล่นพื้นบ้าน',cat:'kids',key:'A',arr:1,text:`[A]มอญซ่อนผ้า [E]ตุ๊กตาอยู่ข้าง[A]หลัง
[D]ไว้โน่นไว้[A]นี่ [E]ฉันจะตีก้น[A]เธอ`},
{id:'amazing-grace',title:'Amazing Grace',artist:'John Newton',cat:'inter',key:'G',text:`# Verse 1
A[G]mazing grace, how [C]sweet the [G]sound
That saved a wretch like [D]me
I [G]once was lost, but [C]now am [G]found
Was [Em]blind, but [D]now I [G]see

# Verse 2
'Twas [G]grace that taught my [C]heart to [G]fear
And grace my fears re[D]lieved
How [G]precious did that [C]grace ap[G]pear
The [Em]hour I [D]first be[G]lieved`},
{id:'rising-sun',title:'House of the Rising Sun',artist:'เพลงพื้นบ้านอเมริกัน',cat:'inter',key:'Am',text:`# Verse 1
There [Am]is a [C]house in [D]New Or[F]leans
They [Am]call the [C]Rising [E]Sun
And it's [Am]been the [C]ruin of [D]many a poor [F]boy
And [Am]God, I [E]know I'm [Am]one

# Verse 2
My [Am]mother [C]was a [D]tail[F]or
She [Am]sewed my [C]new blue [E]jeans
My [Am]father [C]was a [D]gambling [F]man
[Am]Down in [E]New Or[Am]leans`},
{id:'auld-lang-syne',title:'Auld Lang Syne',artist:'Robert Burns',cat:'inter',key:'G',text:`# Verse
Should [G]auld acquaintance [D]be forgot
And [G]never brought to [C]mind
Should [G]auld acquaintance [D]be forgot
And [C]auld [D]lang [G]syne

# Chorus
For [G]auld lang [D]syne, my dear
For [G]auld lang [C]syne
We'll [G]take a cup of [D]kindness yet
For [C]auld [D]lang [G]syne`},
{id:'jingle-bells',title:'Jingle Bells',artist:'James Lord Pierpont',cat:'inter',key:'G',text:`# Verse
[G]Dashing through the snow, in a one-horse open [C]sleigh
[Am]O'er the fields we [D]go, laughing all the [G]way
[G]Bells on bobtail ring, making spirits [C]bright
What [Am]fun it is to [D]ride and sing a sleighing song to[G]night

# Chorus
Oh, [G]jingle bells, jingle bells, jingle all the way
[C]Oh what fun it [G]is to ride in a [A7]one-horse open [D7]sleigh, hey
[G]Jingle bells, jingle bells, jingle all the way
[C]Oh what fun it [G]is to ride in a [D7]one-horse open [G]sleigh`},
{id:'silent-night',title:'Silent Night',artist:'Franz Xaver Gruber',cat:'inter',key:'C',text:`# Verse
[C]Silent night, holy night
[G]All is calm, [C]all is bright
[F]Round yon Virgin [C]Mother and Child
[F]Holy Infant so [C]tender and mild
[G]Sleep in heavenly [C]peace
[C]Sleep in [G]heavenly [C]peace`},
{id:'happy-birthday',title:'Happy Birthday to You',artist:'เพลงดั้งเดิม',cat:'inter',key:'C',text:`Happy [C]birthday to [G]you
Happy birthday to [C]you
Happy birthday dear [F]friend
Happy [C]birthday [G]to [C]you`},
{id:'clementine',title:'Oh My Darling, Clementine',artist:'Percy Montrose',cat:'inter',key:'G',text:`# Verse
In a [G]cavern, in a canyon, excavating for a [D]mine
Dwelt a [C]miner, forty-[G]niner, and his [D]daughter Clemen[G]tine

# Chorus
Oh my [G]darling, oh my darling, oh my darling Clemen[D]tine
You are [C]lost and gone for[G]ever, dreadful [D]sorry, Clemen[G]tine`},
{id:'saints',title:'When the Saints Go Marching In',artist:'เพลงสวดดั้งเดิม',cat:'inter',key:'G',text:`Oh when the [G]saints go marching in
Oh when the saints go marching [D]in
Oh Lord I [G]want to [G7]be in that [C]number
When the [G]saints go [D]marching [G]in`},
{id:'red-river-valley',title:'Red River Valley',artist:'เพลงพื้นบ้านอเมริกาเหนือ',cat:'inter',key:'G',text:`# Verse
From this [G]valley they [D]say you are [G]going
We will miss your bright eyes and sweet [D]smile
For they [G]say you are [G7]taking the [C]sunshine
That has [D]brightened our pathway a[G]while

# Chorus
Come and [G]sit by my [D]side if you [G]love me
Do not hasten to bid me a[D]dieu
But re[G]member the [G7]Red River [C]Valley
And the [D]cowboy who loved you so [G]true`},
{id:'greensleeves',title:'Greensleeves',artist:'เพลงพื้นบ้านอังกฤษ',cat:'inter',key:'Am',text:`# Verse
A[Am]las, my [C]love, you [G]do me [Em]wrong
To [Am]cast me off dis[E]courteously
For [Am]I have [C]loved you [G]so [Em]long
De[Am]lighting [E]in your [Am]company

# Chorus
[C]Greensleeves was [G]all my [Em]joy
[Am]Greensleeves was [E]my delight
[C]Greensleeves was my [G]heart of [Em]gold
And [Am]who but my [E]lady [Am]Greensleeves`},
{id:'scarborough-fair',title:'Scarborough Fair',artist:'เพลงพื้นบ้านอังกฤษ',cat:'inter',key:'Am',text:`[Am]Are you going to [G]Scarborough [Am]Fair
[C]Parsley, [Am]sage, rose[D]mary and [Am]thyme
Re[Am]member [C]me to one who lives [G]there
[Am]She once [G]was a true love of [Am]mine`},
{id:'twinkle',title:'Twinkle Twinkle Little Star',artist:'Jane Taylor',cat:'kids',key:'C',text:`[C]Twinkle, twinkle, [F]little [C]star
[F]How I [C]wonder [G]what you [C]are
[C]Up a[F]bove the [C]world so [G]high
[C]Like a [F]diamond [C]in the [G]sky
[C]Twinkle, twinkle, [F]little [C]star
[F]How I [C]wonder [G]what you [C]are`},
{id:'oh-susanna',title:'Oh! Susanna',artist:'Stephen Foster',cat:'inter',key:'D',text:`# Verse
I [D]come from Alabama with my banjo on my [A]knee
I'm [D]going to Louisiana, my true love [A]for to [D]see

# Chorus
[G]Oh! Susanna, oh [D]don't you cry for [A]me
I [D]come from Alabama with my banjo [A]on my [D]knee`},
{id:'down-in-the-valley',title:'Down in the Valley',artist:'เพลงพื้นบ้านอเมริกัน',cat:'inter',key:'G',text:`[G]Down in the valley, the valley so [D]low
Hang your head over, hear the wind [G]blow
[G]Hear the wind blow, dear, hear the wind [D]blow
Hang your head over, hear the wind [G]blow`},
{id:'home-on-the-range',title:'Home on the Range',artist:'Brewster M. Higley',cat:'inter',key:'G',text:`# Verse
Oh, [G]give me a home where the [C]buffalo roam
Where the [G]deer and the antelope [D]play
Where [G]seldom is heard a dis[C]couraging word
And the [G]skies are not [D]cloudy all [G]day

# Chorus
[G]Home, [D]home on the [G]range
Where the [Em]deer and the [A7]antelope [D]play
Where [G]seldom is heard a dis[C]couraging word
And the [G]skies are not [D]cloudy all [G]day`},
{id:'prog-1564',title:'ทางคอร์ด 1–5–6–4',artist:'ทางป๊อปที่เจอบ่อยที่สุด',cat:'practice',key:'C',text:`# วนดีดห้องละ 4 จังหวะ
[C] / / / [G] / / /
[Am] / / / [F] / / /`},
{id:'prog-1645',title:'ทางคอร์ด 1–6–4–5',artist:'ทางเพลงช้ายุคเก่า',cat:'practice',key:'G',text:`# วนดีดห้องละ 4 จังหวะ
[G] / / / [Em] / / /
[C] / / / [D] / / /`},
{id:'prog-251',title:'ทางคอร์ด 2–5–1',artist:'ทางแจ๊สพื้นฐาน',cat:'practice',key:'C',text:`# วนดีดห้องละ 4 จังหวะ
[Dm7] / / / [G7] / / /
[Cmaj7] / / / [Cmaj7] / / /`},
{id:'prog-canon',title:'ทางคอร์ด Canon',artist:'Johann Pachelbel',cat:'practice',key:'D',text:`# วนดีดคอร์ดละ 2 จังหวะ
[D] / [A] / [Bm] / [F#m] /
[G] / [D] / [G] / [A] /`},
{id:'prog-blues',title:'บลูส์ 12 ห้อง',artist:'ทางบลูส์มาตรฐาน',cat:'practice',key:'A',text:`# วนดีดห้องละ 4 จังหวะ
[A7] / / / [A7] / / / [A7] / / / [A7] / / /
[D7] / / / [D7] / / / [A7] / / / [A7] / / /
[E7] / / / [D7] / / / [A7] / / / [E7] / / /`}
];
