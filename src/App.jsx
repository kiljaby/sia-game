import { useState, useEffect, useCallback, useRef } from "react";

/* ============================================================
   🧚‍♀️  시아의 마법 왕국 대모험  v4.0
   ✦ 1일 미션 + 스티커 보상 + 뱃지 시스템
   ✦ 관리자 대시보드 (오답 기록·세션·통계)
   ✦ 모든 기록 영구 저장 (localStorage)
   ============================================================ */

// ── 게임 설정 ─────────────────────────────────────────────────
const DIFF = {
  names:  ["🌱 1학년","🌊 2학년","🔥 3학년"],
  colors: ["#22C55E","#3B82F6","#EF4444"],
  pts:    [10,20,35],
};
const CFG = { totalQs:5, winScore:3, upStreak:3, downStreak:2, wrongQMax:15, wrongPickRate:0.42 };
const MIX_SUBJ    = ["수학","국어","통합","한자"];
const INIT_PLAYER = { hp:5,maxHp:5,stars:0,coins:0,level:1,xp:0,xpToNext:100,completedKingdoms:[] };
const KINGDOMS    = [
  {id:"flower",  name:"꽃밭 왕국",   icon:"🌸",subj:"수학",color:"#E8437A",light:"#FFF0F7",monster:"🦋",mname:"나비 마법사"},
  {id:"star",    name:"별빛 왕국",   icon:"⭐",subj:"국어",color:"#7B5EA7",light:"#F5F0FF",monster:"🌙",mname:"달빛 요정"},
  {id:"cloud",   name:"구름 왕국",   icon:"☁️",subj:"통합",color:"#3A8CC7",light:"#EEF8FF",monster:"🐑",mname:"구름 양"},
  {id:"hanja",   name:"한자 왕국",   icon:"🀄",subj:"한자",color:"#D97706",light:"#FFFBEB",monster:"🐉",mname:"황금 용"},
  {id:"rainbow", name:"무지개 왕국", icon:"🌈",subj:"혼합",color:"#7C3AED",light:"#F5F0FF",monster:"🦄",mname:"무지개 유니콘",locked:true},
];

// ── 보상 시스템 ───────────────────────────────────────────────
const BADGES = [
  {id:"bronze",  need:10,  icon:"🥉",name:"브론즈 요정",  color:"#B8860B",bg:"#FFF8E1"},
  {id:"silver",  need:20,  icon:"🥈",name:"실버 요정",    color:"#757575",bg:"#F5F5F5"},
  {id:"gold",    need:30,  icon:"🥇",name:"골드 요정",    color:"#F9A825",bg:"#FFFDE7"},
  {id:"diamond", need:50,  icon:"💎",name:"다이아 요정",  color:"#1565C0",bg:"#E3F2FD"},
  {id:"rainbow", need:100, icon:"🌈",name:"무지개 요정",  color:"#AD1457",bg:"#FCE4EC"},
];
const STICKER_SET = ["🌸","⭐","🦋","🌈","🍬","💫","🌺","🎀","🌙","🐝","🌻","🦄","🍭","💎","🎆","🌟","🎨","🌷","🦊","🎪"];
const MISSION_REQ  = 3;    // 하루 몇 왕국 클리어 = 스티커 1개
const ADMIN_PIN    = "0000";
const todayStr     = () => new Date().toISOString().slice(0,10);

// ── 한자 마스터 ───────────────────────────────────────────────
const HANJA = {
  0:[{h:"山",m:"산",r:"산"},{h:"水",m:"물",r:"수"},{h:"火",m:"불",r:"화"},{h:"木",m:"나무",r:"목"},{h:"土",m:"흙",r:"토"},{h:"日",m:"해",r:"일"},{h:"月",m:"달",r:"월"},{h:"人",m:"사람",r:"인"},{h:"口",m:"입",r:"구"},{h:"手",m:"손",r:"수"},{h:"目",m:"눈",r:"목"},{h:"耳",m:"귀",r:"이"}],
  1:[{h:"大",m:"크다",r:"대"},{h:"小",m:"작다",r:"소"},{h:"上",m:"위",r:"상"},{h:"下",m:"아래",r:"하"},{h:"中",m:"가운데",r:"중"},{h:"左",m:"왼쪽",r:"좌"},{h:"右",m:"오른쪽",r:"우"},{h:"父",m:"아버지",r:"부"},{h:"母",m:"어머니",r:"모"},{h:"子",m:"아들",r:"자"},{h:"女",m:"여자",r:"녀"},{h:"東",m:"동쪽",r:"동"},{h:"西",m:"서쪽",r:"서"},{h:"南",m:"남쪽",r:"남"},{h:"北",m:"북쪽",r:"북"}],
  2:[{h:"一",m:"하나",r:"일"},{h:"二",m:"둘",r:"이"},{h:"三",m:"셋",r:"삼"},{h:"四",m:"넷",r:"사"},{h:"五",m:"다섯",r:"오"},{h:"六",m:"여섯",r:"육"},{h:"七",m:"일곱",r:"칠"},{h:"八",m:"여덟",r:"팔"},{h:"九",m:"아홉",r:"구"},{h:"十",m:"열",r:"십"},{h:"百",m:"백",r:"백"},{h:"千",m:"천",r:"천"}],
};
const HANJA_COMPOUND = [
  {q:"'山水'의 뜻은?",a:"자연 경치",c:["산과 강","자연 경치","산과 바다","산과 하늘"]},
  {q:"'日月'을 우리말로 하면?",a:"해와 달",c:["해와 별","해와 달","달과 별","해와 땅"]},
  {q:"'父母'는 누구인가요?",a:"부모님",c:["할아버지 할머니","형과 누나","부모님","삼촌 이모"]},
  {q:"'大小'의 뜻은?",a:"크고 작음",c:["크고 작음","위와 아래","동서","해와 달"]},
  {q:"'東西南北'은 무엇을 나타내나요?",a:"방향",c:["계절","방향","날씨","숫자"]},
  {q:"'子女'의 뜻은?",a:"아들과 딸",c:["아버지와 어머니","형과 동생","아들과 딸","삼촌과 이모"]},
  {q:"'上下'의 뜻은?",a:"위와 아래",c:["위와 아래","동쪽과 서쪽","크고 작음","앞과 뒤"]},
  {q:"'火山'이 일어나면?",a:"산에 불이 난다",c:["산에 물이 난다","산에 불이 난다","산이 무너진다","산이 자란다"]},
  {q:"'人口'의 뜻은?",a:"사람의 수",c:["사람의 입","사람의 수","사람의 손","사람의 집"]},
  {q:"三+四 = ? (한자 숫자로)",a:"七",c:["六","七","八","五"]},
];

// ── 독해 지문 ─────────────────────────────────────────────────
const READING = {
  0:[
    {passage:"오늘은 비가 왔어요.\n나는 우산을 들고 학교에 갔어요.",q:"오늘의 날씨는?",a:"비가 왔다",c:["비가 왔다","눈이 왔다","맑았다","바람이 불었다"]},
    {passage:"토끼와 거북이가 달리기를 했어요.\n토끼가 잠을 자는 사이 거북이가 이겼어요.",q:"달리기에서 이긴 것은?",a:"거북이",c:["거북이","토끼","여우","사자"]},
    {passage:"날씨가 추워요. 눈이 왔어요.\n아이들이 눈사람을 만들었어요.",q:"아이들이 무엇을 만들었나요?",a:"눈사람",c:["눈사람","모래성","풍선","케이크"]},
    {passage:"강아지가 공을 물어왔어요.\n나는 강아지와 신나게 놀았어요.",q:"나는 무엇을 하며 놀았나요?",a:"강아지와 놀았다",c:["강아지와 놀았다","혼자 책을 읽었다","친구와 축구했다","그림을 그렸다"]},
    {passage:"할머니 댁에 갔어요.\n할머니가 맛있는 밥을 해 주셨어요.",q:"어디에 갔나요?",a:"할머니 댁",c:["할머니 댁","학교","시장","공원"]},
    {passage:"나는 그림을 그렸어요.\n파란 하늘과 하얀 구름을 그렸어요.",q:"무슨 색으로 하늘을 그렸나요?",a:"파란색",c:["파란색","빨간색","노란색","초록색"]},
  ],
  1:[
    {passage:"봄이 오면 꽃이 핍니다.\n나비와 벌이 꽃에 날아옵니다.\n아이들은 꽃밭에서 놀기를 좋아합니다.",q:"봄에 꽃에 날아오는 것은?",a:"나비와 벌",c:["나비와 벌","새와 다람쥐","물고기와 개구리","강아지와 고양이"]},
    {passage:"수영이는 도서관에서 책을 빌렸습니다.\n공룡에 관한 책이었습니다.\n수영이는 밤새 책을 읽었습니다.",q:"수영이가 빌린 책의 주제는?",a:"공룡",c:["공룡","우주","바다","식물"]},
    {passage:"진호는 축구를 좋아합니다.\n매일 친구들과 운동장에서 축구를 합니다.\n오늘은 비가 와서 축구를 못 했습니다.",q:"오늘 축구를 못 한 이유는?",a:"비가 왔기 때문에",c:["비가 왔기 때문에","다리를 다쳐서","시험이 있어서","학교를 안 갔기 때문에"]},
    {passage:"엄마가 시장에 가셨습니다.\n과일 가게에서 사과와 배를 사셨습니다.\n집에 와서 과일을 씻어 주셨습니다.",q:"엄마가 사온 과일은?",a:"사과와 배",c:["사과와 배","포도와 감","귤과 딸기","바나나와 수박"]},
    {passage:"강아지는 기분이 좋을 때 꼬리를 흔듭니다.\n주인을 보면 더욱 신나게 흔들어요.\n이것은 기쁨을 표현하는 것입니다.",q:"강아지가 꼬리를 흔드는 것은?",a:"기쁨을 표현하는 것",c:["기쁨을 표현하는 것","배가 고프다는 것","무섭다는 것","놀고 싶다는 것"]},
    {passage:"나무에 새 한 마리가 앉았습니다.\n새가 예쁜 노래를 불렀습니다.\n다른 새들도 날아와 함께 노래를 불렀습니다.",q:"처음에 나무에 앉은 새는 몇 마리?",a:"한 마리",c:["한 마리","두 마리","여러 마리","없었다"]},
  ],
  2:[
    {passage:"지구는 물이 아주 많은 별입니다.\n바다가 육지보다 훨씬 넓습니다.\n우리가 마실 수 있는 물은 전체의 약 3%밖에 안 됩니다.\n그래서 물을 아껴 써야 합니다.",q:"이 글의 중심 생각은?",a:"물을 아껴 써야 한다",c:["물을 아껴 써야 한다","바다는 매우 넓다","지구는 물의 별이다","물은 3%이다"]},
    {passage:"식물은 햇빛을 받아 스스로 양분을 만듭니다.\n이것을 광합성이라고 합니다.\n광합성이 잘 되려면 햇빛과 물, 이산화탄소가 필요합니다.",q:"광합성에 필요하지 않은 것은?",a:"산소",c:["햇빛","물","이산화탄소","산소"]},
    {passage:"미세먼지는 눈에 보이지 않을 만큼 작은 먼지입니다.\n숨을 쉴 때 몸 안으로 들어와 건강을 해칩니다.\n미세먼지가 많은 날에는 마스크를 써야 합니다.",q:"미세먼지가 많은 날 해야 할 일은?",a:"마스크를 쓴다",c:["마스크를 쓴다","창문을 열어 환기한다","운동장에서 뛴다","물을 많이 마신다"]},
    {passage:"독도는 우리나라 가장 동쪽에 있는 섬입니다.\n동도와 서도 두 개의 큰 섬과 여러 바위로 이루어져 있습니다.\n독도에는 괭이갈매기 등 다양한 생물이 살고 있습니다.",q:"독도가 있는 방향은?",a:"동쪽",c:["동쪽","서쪽","남쪽","북쪽"]},
    {passage:"비가 올 때 하늘에 무지개가 생기는 것을 볼 수 있습니다.\n빛이 빗방울을 통과하면서 여러 색으로 나뉘기 때문입니다.\n무지개는 빨주노초파남보 일곱 가지 색으로 이루어져 있습니다.",q:"무지개는 몇 가지 색인가요?",a:"일곱 가지",c:["다섯 가지","여섯 가지","일곱 가지","여덟 가지"]},
    {passage:"씨앗은 흙 속에서 싹을 틔웁니다.\n처음에는 떡잎이 나오고 그 다음에 줄기와 잎이 자랍니다.\n꽃이 피고 열매를 맺으면 다시 씨앗이 됩니다.",q:"씨앗이 처음 싹을 틔울 때 나오는 것은?",a:"떡잎",c:["떡잎","꽃","열매","뿌리"]},
  ],
};

// ── 국어·통합 문제 DB ──────────────────────────────────────────
const KOREQ = {
  0:[{q:"'동물'이 아닌 것은?",a:"사과",c:["고양이","사과","강아지","토끼"]},{q:"하늘에 있는 것은?",a:"구름",c:["바다","산","구름","강"]},{q:"'작다'의 반대말은?",a:"크다",c:["높다","크다","길다","좁다"]},{q:"'ㄱ'으로 시작하는 동물은?",a:"기린",c:["사자","기린","토끼","말"]},{q:"봄에 피는 꽃은?",a:"벚꽃",c:["국화","벚꽃","코스모스","동백꽃"]},{q:"'빠르다'의 반대말은?",a:"느리다",c:["크다","느리다","높다","무겁다"]},{q:"바른 인사말은?",a:"안녕하세요",c:["고마워","미안해","안녕하세요","잘가"]},{q:"받침이 있는 낱말은?",a:"닭",c:["가","나","다","닭"]},{q:"'탈것'은 무엇인가요?",a:"버스",c:["냉장고","버스","컵","책"]},{q:"미안할 때 하는 말은?",a:"미안해",c:["고마워","미안해","반가워","잘 있어"]},{q:"과일인 것은?",a:"수박",c:["수박","당근","고추","오이"]},{q:"몸을 씻는 곳은?",a:"욕실",c:["욕실","부엌","거실","창고"]}],
  1:[{q:"'기쁘다'와 비슷한 뜻은?",a:"즐겁다",c:["슬프다","무섭다","즐겁다","화나다"]},{q:"일기에 가장 먼저\n쓰는 것은?",a:"날짜",c:["이름","날짜","날씨","내용"]},{q:"'아주 빠르게 달린다'\n꾸며주는 말은?",a:"아주",c:["빠르게","달린다","아주","아주 빠르게"]},{q:"'뜨겁다'의 반대말은?",a:"차갑다",c:["시원하다","차갑다","따뜻하다","뜨겁다"]},{q:"다음 중 높임말은?",a:"주무세요",c:["자요","주무세요","잠자요","자거라"]},{q:"'누가/무엇이'에 해당하는\n문장 성분은?",a:"주어",c:["주어","서술어","목적어","꾸미는 말"]},{q:"이야기에서 사건이\n일어나는 곳은?",a:"배경",c:["인물","사건","배경","주제"]},{q:"'성실하다'의 뜻은?",a:"부지런하고 진실하다",c:["게으르다","부지런하고 진실하다","착하다","똑똑하다"]},{q:"중요한 낱말에 하는 것은?",a:"밑줄 긋기",c:["지우기","색칠하기","밑줄 긋기","접기"]},{q:"나는 밥을 ___.\n(알맞은 말은?)",a:"먹어요",c:["먹어요","먹이요","먹으요","먹이어요"]},{q:"'토끼와 거북이'에서\n이긴 것은?",a:"거북이",c:["토끼","거북이","여우","사자"]},{q:"'꼼꼼하다'의 뜻은?",a:"빠뜨리지 않고 자세하다",c:["빠뜨리지 않고 자세하다","빠르다","용감하다","착하다"]}],
  2:[{q:"'예쁜 나비가 날아요'\n주어는?",a:"나비가",c:["예쁜","나비가","날아요","꽃에서"]},{q:"설명하는 글의 특징은?",a:"사실을 정확히 전달",c:["감동 주는 글","사실을 정확히 전달","상상으로 쓰는 글","일기 같은 글"]},{q:"이야기에서 가장\n긴장되는 부분은?",a:"위기",c:["발단","전개","위기","결말"]},{q:"글의 중심 생각을\n담은 문장은?",a:"중심 문장",c:["뒷받침 문장","중심 문장","제목","결론"]},{q:"흉내내는 말은?",a:"반짝반짝",c:["예쁘다","달리다","반짝반짝","높다"]},{q:"주장하는 글에서\n가장 중요한 것은?",a:"근거",c:["글자 수","그림","근거","감정"]},{q:"'시'의 특징은?",a:"리듬이 있다",c:["길게 쓴다","사실만 쓴다","리듬이 있다","그림이 있다"]},{q:"원인: 비가 와서\n결과: ( ) 을 썼다",a:"우산",c:["모자","우산","장갑","신발"]},{q:"독서 감상문에\n꼭 들어가야 할 것은?",a:"느낀 점",c:["그림","느낀 점","표","사진"]},{q:"내용 흐름을\n나타내는 말은?",a:"이어주는 말",c:["꾸미는 말","이어주는 말","높임말","흉내내는 말"]},{q:"띄어쓰기가 맞는 것은?",a:"나는 학교에 가요",c:["나는학교에가요","나는 학교에가요","나는학교에 가요","나는 학교에 가요"]},{q:"'해가 뜨다'\n'뜨다'의 뜻은?",a:"위로 올라오다",c:["물에 떠다니다","위로 올라오다","빠지다","움직이다"]}],
};
const SCIENCEQ = {
  0:[{q:"봄에 볼 수 있는 것은?",a:"벚꽃",c:["눈사람","벚꽃","단풍","수박"]},{q:"낙엽이 떨어지는 계절은?",a:"가을",c:["봄","여름","가을","겨울"]},{q:"알에서 태어나는 동물은?",a:"닭",c:["강아지","고양이","닭","돼지"]},{q:"씨앗을 옮겨주는 곤충은?",a:"나비",c:["거미","나비","달팽이","지렁이"]},{q:"채소인 것은?",a:"당근",c:["당근","사과","딸기","포도"]},{q:"겨울에 하는 놀이는?",a:"눈썰매",c:["수영","낚시","눈썰매","해수욕"]},{q:"소리를 듣는\n신체 부위는?",a:"귀",c:["눈","코","귀","입"]},{q:"불이 났을 때\n해야 할 일은?",a:"119에 신고",c:["숨어 있는다","불 향해 뛴다","119에 신고","창문 열어둔다"]},{q:"냄새를 맡는\n신체 부위는?",a:"코",c:["눈","코","귀","입"]},{q:"물에서 사는 동물은?",a:"물고기",c:["독수리","물고기","원숭이","사자"]},{q:"개구리가 겨울잠 후\n깨는 계절은?",a:"봄",c:["여름","봄","가을","겨울"]},{q:"새의 몸을\n덮고 있는 것은?",a:"깃털",c:["비늘","털","깃털","가시"]}],
  1:[{q:"길을 건널 때\n올바른 행동은?",a:"초록불일 때 건넌다",c:["빨간불에 뛴다","초록불일 때 건넌다","차가 없으면 바로","눈 감고 건넌다"]},{q:"식물에 필요하지\n않은 것은?",a:"어둠",c:["물","햇빛","어둠","흙"]},{q:"지구를 아끼는 방법은?",a:"쓰레기 분리수거",c:["아무데나 버린다","물 많이 쓴다","쓰레기 분리수거","차를 많이 탄다"]},{q:"계절 순서가 맞는 것은?",a:"봄→여름→가을→겨울",c:["여름→봄→가을→겨울","봄→여름→가을→겨울","겨울→가을→봄→여름","가을→겨울→여름→봄"]},{q:"나비의 한살이 순서는?",a:"알→애벌레→번데기→나비",c:["알→나비→번데기","애벌레→알→나비","알→애벌레→번데기→나비","번데기→알→애벌레"]},{q:"물이 얼음이 되는 온도는?",a:"0°C",c:["10°C","0°C","-10°C","5°C"]},{q:"풀만 먹는 동물은?",a:"토끼",c:["사자","호랑이","토끼","늑대"]},{q:"보름달인 날짜는?",a:"음력 15일",c:["음력 1일","음력 8일","음력 15일","음력 25일"]},{q:"쌀이 자라는 곳은?",a:"논",c:["논","밭","강","바다"]},{q:"가장 더운 계절은?",a:"여름",c:["봄","여름","가을","겨울"]},{q:"열매가 많이 열리는\n계절은?",a:"가을",c:["봄","여름","가을","겨울"]},{q:"공기가 없으면?",a:"숨을 쉴 수 없다",c:["더위를 모른다","숨을 쉴 수 없다","배가 고프다","잠을 못 잔다"]}],
  2:[{q:"식물의 뿌리 역할이\n아닌 것은?",a:"광합성",c:["물 흡수","지지","저장","광합성"]},{q:"자석에서 철이\n붙는 부분은?",a:"N극과 S극",c:["가운데","N극과 S극","옆면","자석 전체"]},{q:"새끼를 직접 낳는 동물은?",a:"강아지",c:["나비","개구리","강아지","닭"]},{q:"흙이 물에 씻겨\n이동하는 현상은?",a:"침식",c:["증발","침식","응결","결빙"]},{q:"스스로 빛을 내는 것은?",a:"태양",c:["달","금성","태양","화성"]},{q:"소금물에서 소금을\n얻는 방법은?",a:"증발",c:["거르기","자석 이용","증발","체로 거르기"]},{q:"그림자의 방향은?",a:"태양 반대 방향",c:["태양 방향","태양 반대 방향","북쪽","남쪽"]},{q:"식물이 양분을\n만드는 작용은?",a:"광합성",c:["증산","흡수","광합성","호흡"]},{q:"같은 극의 자석을\n가까이 하면?",a:"밀어낸다",c:["밀어낸다","당긴다","아무 반응","붙는다"]},{q:"뼈와 근육의 역할이\n아닌 것은?",a:"소화",c:["몸 지지","움직임","소화","보호"]},{q:"그림자가 가장 짧을 때는?",a:"낮 12시 (정오)",c:["아침 6시","낮 12시 (정오)","저녁 6시","밤 12시"]},{q:"광합성에 필요하지\n않은 것은?",a:"산소",c:["햇빛","물","이산화탄소","산소"]}],
};

// ── 수학 동적 생성 ────────────────────────────────────────────
const nearNums = (n,cnt) => {
  const set=new Set(); let d=1;
  while(set.size<cnt){if(n+d>0)set.add(n+d);if(n-d>0)set.add(n-d);d++;}
  return [...set].slice(0,cnt);
};
function genMathQs(dlv,count=18){
  const pool=[];
  if(dlv===0){
    for(let t=2;t<=5;t++)for(let n=1;n<=9;n++){const r=t*n;pool.push({q:`${t} × ${n} = ?`,a:`${r}`,c:shuf([`${r}`,...nearNums(r,3).map(String)]),tag:"mul"});}
    for(let i=0;i<12;i++){const tens=Math.floor(Math.random()*8)+1,ones=Math.floor(Math.random()*9),add=Math.floor(Math.random()*(9-ones)),a=tens*10+ones,b=add,r=a+b;pool.push({q:`${a} + ${b} = ?`,a:`${r}`,c:shuf([`${r}`,...nearNums(r,3).map(String)]),tag:"add"});}
    for(let i=0;i<12;i++){const tens=Math.floor(Math.random()*8)+1,ones=Math.floor(Math.random()*9)+1,sub=Math.floor(Math.random()*ones)+1,a=tens*10+ones,b=sub,r=a-b;if(r>0)pool.push({q:`${a} - ${b} = ?`,a:`${r}`,c:shuf([`${r}`,...nearNums(r,3).map(String)]),tag:"sub"});}
  } else if(dlv===1){
    for(let t=6;t<=9;t++)for(let n=1;n<=9;n++){const r=t*n;pool.push({q:`${t} × ${n} = ?`,a:`${r}`,c:shuf([`${r}`,...nearNums(r,3).map(String)]),tag:"mul"});}
    for(let i=0;i<14;i++){const a=Math.floor(Math.random()*50)+15,b=Math.floor(Math.random()*50)+15,r=a+b;if(r<=99)pool.push({q:`${a} + ${b} = ?`,a:`${r}`,c:shuf([`${r}`,...nearNums(r,3).map(String)]),tag:"add"});}
    for(let i=0;i<14;i++){const a=Math.floor(Math.random()*60)+30,b=Math.floor(Math.random()*29)+10,r=a-b;if(r>0)pool.push({q:`${a} - ${b} = ?`,a:`${r}`,c:shuf([`${r}`,...nearNums(r,3).map(String)]),tag:"sub"});}
    for(let i=0;i<10;i++){const t=Math.floor(Math.random()*8)+2,n=Math.floor(Math.random()*9)+1,r=t*n;pool.push({q:`${t} × □ = ${r}\n□ = ?`,a:`${n}`,c:shuf([`${n}`,...nearNums(n,3).filter(x=>x>=1&&x<=9).map(String)]),tag:"blank"});}
  } else {
    for(let i=0;i<12;i++){const a=Math.floor(Math.random()*700)+100,b=Math.floor(Math.random()*90)+10,r=a+b;pool.push({q:`${a} + ${b} = ?`,a:`${r}`,c:shuf([`${r}`,...nearNums(r,3).map(String)]),tag:"add"});}
    for(let i=0;i<12;i++){const a=Math.floor(Math.random()*700)+200,b=Math.floor(Math.random()*90)+10,r=a-b;if(r>0)pool.push({q:`${a} - ${b} = ?`,a:`${r}`,c:shuf([`${r}`,...nearNums(r,3).map(String)]),tag:"sub"});}
    const wp=[()=>{const t=Math.floor(Math.random()*8)+2,n=Math.floor(Math.random()*9)+1,r=t*n;return{q:`한 묶음에 ${t}개씩\n${n}묶음이면 모두 몇 개?`,a:`${r}개`,c:shuf([`${r}개`,...nearNums(r,3).map(v=>`${v}개`)]),tag:"word"};},()=>{const t=Math.floor(Math.random()*8)+2,n=Math.floor(Math.random()*9)+1,r=t*n;return{q:`한 줄에 ${t}명씩\n${n}줄이면 모두 몇 명?`,a:`${r}명`,c:shuf([`${r}명`,...nearNums(r,3).map(v=>`${v}명`)]),tag:"word"};}];
    for(let i=0;i<10;i++)pool.push(wp[i%2]());
  }
  return shuf(pool).slice(0,count);
}

// ── 한자 동적 생성 ────────────────────────────────────────────
function genHanjaQs(dlv,count=16){
  const chars=HANJA[dlv];if(!chars)return[];
  const pool=[];
  for(let i=0;i<count*4;i++){
    const entry=chars[Math.floor(Math.random()*chars.length)];
    const others=shuf(chars.filter(e=>e.h!==entry.h));
    const qType=Math.floor(Math.random()*(dlv===0?2:3));
    let q,a,c;
    if(qType===0){q=`'${entry.h}'의 뜻은?`;a=entry.m;c=shuf([a,...others.slice(0,3).map(e=>e.m)]);}
    else if(qType===1){q=`'${entry.m}'을(를) 나타내는\n한자는?`;a=entry.h;c=shuf([a,...others.slice(0,3).map(e=>e.h)]);}
    else{q=`'${entry.h}'의 음(소리)은?`;a=entry.r;const wr=shuf(others.map(e=>e.r).filter(r=>r!==a)).slice(0,3);c=shuf([a,...wr]);}
    if(c.length===4)pool.push({q,a,c,subj:"한자",dlv,hjChar:entry.h});
  }
  const seen=new Set();const unique=pool.filter(it=>{if(seen.has(it.q))return false;seen.add(it.q);return true;});
  let result=shuf(unique).slice(0,dlv===2?count-4:count);
  if(dlv===2)result=shuf([...result,...shuf(HANJA_COMPOUND).slice(0,4)]).slice(0,count);
  return result;
}

// ── 유사 문제 생성 ────────────────────────────────────────────
function generateSimilar(wrongQ){
  const{subj,dlv,tag,hjChar}=wrongQ;
  if(subj==="수학"&&tag){const pool=genMathQs(dlv,6).filter(q=>q.tag===tag);const pick=pool[Math.floor(Math.random()*pool.length)];return pick?{...pick,subj,dlv,fromWrong:true,retries:0}:null;}
  if(subj==="한자"&&hjChar){const chars=HANJA[dlv]||HANJA[1];const entry=chars.find(e=>e.h===hjChar);if(entry){const others=shuf(chars.filter(e=>e.h!==entry.h));const q=`'${entry.h}'의 음(소리)은?`;const a=entry.r;const wr=shuf(others.map(e=>e.r).filter(r=>r!==a)).slice(0,3);if(wr.length===3)return{q,a,c:shuf([a,...wr]),subj:"한자",dlv,hjChar:entry.h,fromWrong:true,retries:0};}}
  if(subj==="국어"&&wrongQ.passage){const pool=READING[dlv]||READING[1];const other=pool.filter(p=>p.q!==wrongQ.q);const pick=other[Math.floor(Math.random()*other.length)];return pick?{...pick,subj:"국어",dlv,fromWrong:true,retries:0}:null;}
  return null;
}

// ── 유틸 ─────────────────────────────────────────────────────
const shuf=arr=>{const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};

// ── 전역 CSS ─────────────────────────────────────────────────
const GLOBAL_CSS=`
  @import url('https://fonts.googleapis.com/css2?family=Gaegu:wght@700&family=Noto+Sans+KR:wght@400;700&display=swap');
  *{box-sizing:border-box;}body{margin:0;font-family:'Noto Sans KR',sans-serif;}
  @keyframes floatY{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}
  @keyframes sparkle{0%{transform:scale(0) rotate(0);opacity:0}60%{transform:scale(1.3) rotate(180deg);opacity:1}100%{transform:scale(0) rotate(360deg);opacity:0}}
  @keyframes shakeX{0%,100%{transform:translateX(0)}25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
  @keyframes popIn{0%{transform:scale(.72);opacity:0}70%{transform:scale(1.06)}100%{transform:scale(1);opacity:1}}
  @keyframes fadeUp{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:translateY(0)}}
  @keyframes bounceU{0%,100%{transform:translateY(0)}50%{transform:translateY(-20px)}}
  @keyframes twinkle{0%,100%{opacity:.2;transform:scale(.8)}50%{opacity:1;transform:scale(1.3)}}
  @keyframes hbeat{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}
  @keyframes slideIn{from{transform:translateX(44px) scale(.92);opacity:0}to{transform:none;opacity:1}}
  @keyframes bump{0%{transform:scale(1)}35%{transform:scale(1.14)}70%{transform:scale(.96)}100%{transform:scale(1)}}
  @keyframes stickerPop{0%{transform:scale(0) rotate(-20deg);opacity:0}60%{transform:scale(1.3) rotate(5deg)}100%{transform:scale(1) rotate(0);opacity:1}}
  @keyframes badgeGlow{0%,100%{box-shadow:0 0 10px rgba(255,215,0,.4)}50%{box-shadow:0 0 30px rgba(255,215,0,.9)}}
  .flt{animation:floatY 3s ease-in-out infinite}
  .shk{animation:shakeX .42s ease-in-out}
  .bnc{animation:bounceU .65s ease-in-out}
  .pop{animation:popIn .34s ease-out forwards}
  .fup{animation:fadeUp .48s ease-out forwards}
  .sli{animation:slideIn .34s cubic-bezier(.34,1.56,.64,1) forwards}
  .stk-pop{animation:stickerPop .5s cubic-bezier(.34,1.56,.64,1) forwards}
`;

/* ============================================================
   MAIN APP
   ============================================================ */
export default function SiaMagicRPG(){
  // ── 화면 ──────────────────────────────────────────────────
  const [screen, setScreen] = useState("title");

  // ── 게임 상태 ─────────────────────────────────────────────
  const [player,       setPlayer]       = useState(INIT_PLAYER);
  const [wrongQueue,   setWrongQueue]   = useState([]);
  const [battle,       setBattle]       = useState(null);

  // ── 보상 상태 ─────────────────────────────────────────────
  const [stickers,       setStickers]       = useState(0);
  const [badges,         setBadges]         = useState([]);
  const [dailyData,      setDailyData]      = useState({date:"",kingdoms:[],missionDone:false});
  const [missionHistory, setMissionHistory] = useState([]);

  // ── 기록 상태 (영구) ──────────────────────────────────────
  const [sessionHistory, setSessionHistory] = useState([]);
  const [wrongHistory,   setWrongHistory]   = useState([]);

  // ── UI 상태 ───────────────────────────────────────────────
  const [newBadge,          setNewBadge]          = useState(null);
  const [showMissionPopup,  setShowMissionPopup]  = useState(false);

  // ── refs ──────────────────────────────────────────────────
  const playerRef      = useRef(player);
  const wrongQueueRef  = useRef(wrongQueue);
  const stickersRef    = useRef(stickers);
  const badgesRef      = useRef(badges);
  const battleWrongsRef = useRef([]);
  const sessionPools   = useRef({});
  const usedInSession  = useRef({});
  const loadedRef      = useRef(false);

  useEffect(()=>{playerRef.current=player;},[player]);
  useEffect(()=>{wrongQueueRef.current=wrongQueue;},[wrongQueue]);
  useEffect(()=>{stickersRef.current=stickers;},[stickers]);
  useEffect(()=>{badgesRef.current=badges;},[badges]);

  // ── CSS 주입 ──────────────────────────────────────────────
  useEffect(()=>{
    const el=document.createElement("style");el.textContent=GLOBAL_CSS;document.head.appendChild(el);
    return()=>document.head.removeChild(el);
  },[]);

  // ── 자동 저장 ─────────────────────────────────────────────
  useEffect(()=>{
    if(!loadedRef.current)return;
    try{
      localStorage.setItem("sia_v4",JSON.stringify({
        p:player,wq:wrongQueue,
        stickers,badges,dailyData,missionHistory,
        sessionHistory,wrongHistory,
      }));
    }catch{}
  },[player,wrongQueue,stickers,badges,dailyData,missionHistory,sessionHistory,wrongHistory]);

  // ── 불러오기 ──────────────────────────────────────────────
  useEffect(()=>{
    try{
      const raw=localStorage.getItem("sia_v4");
      if(raw){
        const d=JSON.parse(raw);
        if(d.p)  setPlayer(prev=>({...prev,...d.p}));
        if(d.wq) setWrongQueue(d.wq);
        if(d.stickers!==undefined) setStickers(d.stickers);
        if(d.badges)         setBadges(d.badges);
        if(d.dailyData)      setDailyData(d.dailyData);
        if(d.missionHistory) setMissionHistory(d.missionHistory);
        if(d.sessionHistory) setSessionHistory(d.sessionHistory);
        if(d.wrongHistory)   setWrongHistory(d.wrongHistory);
      }
    }catch{}
    loadedRef.current=true;
  },[]);

  // ── 뱃지 체크 ─────────────────────────────────────────────
  const checkBadges = useCallback((newCount)=>{
    const current = badgesRef.current;
    const earned  = BADGES.filter(b=>newCount>=b.need && !current.includes(b.id));
    if(earned.length>0){
      setBadges(prev=>[...prev,...earned.map(b=>b.id)]);
      setNewBadge(earned[earned.length-1]);
      setTimeout(()=>setNewBadge(null),4000);
    }
  },[]);

  // ── 왕국 클리어 처리 (일일 미션) ─────────────────────────
  const handleKingdomWin = useCallback((kingdomId)=>{
    const today=todayStr();
    setDailyData(prev=>{
      const isToday=prev.date===today;
      const base=isToday?prev:{date:today,kingdoms:[],missionDone:false};
      const newKingdoms=[...new Set([...base.kingdoms,kingdomId])];
      const shouldAward=newKingdoms.length>=MISSION_REQ && !base.missionDone;
      if(shouldAward){
        const newCount=stickersRef.current+1;
        setStickers(newCount);
        checkBadges(newCount);
        setShowMissionPopup(true);
        setTimeout(()=>setShowMissionPopup(false),3500);
        setMissionHistory(mh=>[
          ...mh.filter(m=>m.date!==today),
          {date:today,kingdoms:newKingdoms.length,sticker:1}
        ].slice(-60));
      }
      return{date:today,kingdoms:newKingdoms,missionDone:base.missionDone||shouldAward};
    });
  },[checkBadges]);

  // ── 세션 종료 기록 ────────────────────────────────────────
  const finalizeSession = useCallback((kingdom,score,totalQs,diff)=>{
    const wrongs=[...battleWrongsRef.current];
    battleWrongsRef.current=[];
    const session={
      date:new Date().toISOString(),
      kingdom:kingdom.name,kingdomId:kingdom.id,
      score,totalQs,accuracy:Math.round(score/totalQs*100),
      diff:DIFF.names[diff],wrongs,
    };
    setSessionHistory(sh=>[...sh,session].slice(-200));
    if(wrongs.length>0)
      setWrongHistory(wh=>[...wh,...wrongs].slice(-300));
  },[]);

  // ── 세션 풀 생성 ──────────────────────────────────────────
  const buildPool=useCallback((subj,dlv)=>{
    const key=`${subj}_${dlv}`;
    if(sessionPools.current[key])return;
    if(subj==="수학"){sessionPools.current[key]=shuf(genMathQs(dlv,18));return;}
    if(subj==="한자"){sessionPools.current[key]=shuf(genHanjaQs(dlv,16));return;}
    if(subj==="국어"){
      const vocab  =shuf(KOREQ[dlv]||KOREQ[1]).map(q=>({...q,subj:"국어",dlv}));
      const reading=shuf(READING[dlv]||READING[1]).map(q=>({...q,subj:"국어",dlv}));
      sessionPools.current[key]=shuf([...vocab,...reading]);return;
    }
    sessionPools.current[key]=shuf((SCIENCEQ[dlv]||SCIENCEQ[1]).map(q=>({...q,subj:"통합",dlv})));
  },[]);

  const chooseSubj=subj=>subj==="혼합"?MIX_SUBJ[Math.floor(Math.random()*MIX_SUBJ.length)]:subj;

  // ── 문제 선택 ─────────────────────────────────────────────
  const pickQ=useCallback((subj,dlv)=>{
    const wq=wrongQueueRef.current;
    if(wq.length>0&&Math.random()<CFG.wrongPickRate)return{...wq[0],fromWrong:true};
    buildPool(subj,dlv);
    const key=`${subj}_${dlv}`;
    const pool=sessionPools.current[key]||[];
    const used=usedInSession.current[key]||[];
    const avail=pool.map((_,i)=>i).filter(i=>!used.includes(i));
    let idx;
    if(!avail.length){usedInSession.current[key]=[];idx=0;}
    else{idx=avail[Math.floor(Math.random()*avail.length)];usedInSession.current[key]=[...(usedInSession.current[key]||[]),idx];}
    return pool[idx]?{...pool[idx]}:pool[0];
  },[buildPool]);

  // ── 배틀 시작 ─────────────────────────────────────────────
  const startBattle=useCallback((kingdom)=>{
    sessionPools.current={};usedInSession.current={};
    battleWrongsRef.current=[];
    const diff=1;
    const subj=chooseSubj(kingdom.subj);
    buildPool(subj,diff);
    const q=pickQ(subj,diff);
    if(!q)return;
    setBattle({kingdom,qNum:0,score:0,diff,cc:0,cw:0,q,choices:shuf(q.c||[]),
               selected:null,correct:null,effect:"",res:null,diffMsg:null});
    setScreen("battle");
  },[buildPool,pickQ]);

  // ── 답 선택 ───────────────────────────────────────────────
  const selectAnswer=useCallback((choice)=>{
    setBattle(prev=>{
      if(!prev||prev.selected!==null||prev.res!==null)return prev;
      const{kingdom,qNum,score,diff,cc,cw,q}=prev;
      const isOk=choice===q.a;

      // 오답 기록 (배틀 내)
      if(!isOk){
        const entry={date:new Date().toISOString(),q:q.q,a:q.a,subj:q.subj,kingdom:kingdom.name,diff:DIFF.names[diff]};
        battleWrongsRef.current=[...battleWrongsRef.current,entry];
      }

      // 적응형 난이도
      let newCC=isOk?cc+1:0,newCW=isOk?0:cw+1,newDiff=diff,diffMsg=null;
      if(isOk&&newCC>=CFG.upStreak&&diff<2){newDiff++;newCC=0;diffMsg={text:`🔥 ${DIFF.names[newDiff]} 수준으로 UP!`,up:true};}
      else if(!isOk&&newCW>=CFG.downStreak&&diff>0){newDiff--;newCW=0;diffMsg={text:`💪 ${DIFF.names[newDiff]} 수준으로 DOWN`,up:false};}

      const nextScore=score+(isOk?1:0);
      const nextQNum=qNum+1;
      const done=nextQNum>=CFG.totalQs;

      if(isOk){
        setPlayer(p=>{const newXp=p.xp+DIFF.pts[diff],lvUp=newXp>=p.xpToNext;return{...p,stars:p.stars+DIFF.pts[diff],coins:p.coins+Math.ceil(DIFF.pts[diff]/10),xp:lvUp?newXp-p.xpToNext:newXp,level:lvUp?p.level+1:p.level,xpToNext:lvUp?p.xpToNext+60:p.xpToNext};});
        if(q.fromWrong)setWrongQueue(wq=>wq.filter(it=>it.q!==q.q));
      }else{
        const sim=generateSimilar(q);
        setWrongQueue(wq=>{
          const base=q.fromWrong?wq.map(it=>it.q===q.q?{...it,retries:(it.retries||0)+1}:it):wq;
          return sim?[...base,sim].slice(-CFG.wrongQMax):base;
        });
        const newHp=Math.max(0,playerRef.current.hp-1);
        setPlayer(p=>({...p,hp:newHp}));
        if(newHp===0){
          setTimeout(()=>{finalizeSession(kingdom,nextScore,CFG.totalQs,newDiff);},200);
          return{...prev,selected:choice,correct:false,effect:"wrong",cc:newCC,cw:newCW,diff:newDiff,diffMsg,res:"gameover"};
        }
      }

      setTimeout(()=>{
        setBattle(cur=>{
          if(!cur||cur.res!==null)return cur;
          if(done){
            const win=nextScore>=CFG.winScore;
            finalizeSession(kingdom,nextScore,CFG.totalQs,newDiff);
            if(win){
              setPlayer(p=>{const nc=[...new Set([...p.completedKingdoms,kingdom.id])];return{...p,completedKingdoms:nc};});
              handleKingdomWin(kingdom.id);
            }
            return{...cur,res:win?"win":"lose",diffMsg:null};
          }
          const subj=chooseSubj(kingdom.subj);
          buildPool(subj,newDiff);
          const nq=pickQ(subj,newDiff);
          if(!nq)return cur;
          return{...cur,qNum:nextQNum,score:nextScore,diff:newDiff,cc:newCC,cw:newCW,q:nq,choices:shuf(nq.c||[]),selected:null,correct:null,effect:"",diffMsg:null};
        });
      },isOk?1300:1500);

      return{...prev,selected:choice,correct:isOk,effect:isOk?"correct":"wrong",score:nextScore,cc:newCC,cw:newCW,diff:newDiff,diffMsg};
    });
    setTimeout(()=>setBattle(cur=>cur?{...cur,diffMsg:null}:cur),2500);
  },[pickQ,buildPool,finalizeSession,handleKingdomWin]);

  // ── 파생 ─────────────────────────────────────────────────
  const rainbowOpen=["flower","star","cloud","hanja"].every(id=>player.completedKingdoms.includes(id));
  const kingdoms=KINGDOMS.map(k=>k.id==="rainbow"?{...k,locked:!rainbowOpen}:k);
  const todayKingdoms=(dailyData.date===todayStr()?dailyData.kingdoms:[]).length;

  return(
    <div style={{minHeight:"100vh",background:"linear-gradient(160deg,#FFE8F5 0%,#EBE0FF 50%,#DCF0FF 100%)",overflow:"hidden",position:"relative"}}>
      <BgDeco/>
      {/* 오버레이 모달들 */}
      {showMissionPopup&&<MissionCompletePopup stickers={stickers} onClose={()=>setShowMissionPopup(false)}/>}
      {newBadge&&<BadgePopup badge={newBadge} onClose={()=>setNewBadge(null)}/>}
      <div style={{position:"relative",zIndex:1}}>
        {screen==="title"&&<TitleScreen player={player} stickers={stickers} badges={badges} todayKingdoms={todayKingdoms} onStart={()=>setScreen("map")}/>}
        {screen==="map"&&<MapScreen player={player} kingdoms={kingdoms} stickers={stickers} badges={badges} todayKingdoms={todayKingdoms} onSelect={startBattle} onStickers={()=>setScreen("stickers")} onAdmin={()=>setScreen("admin")} onReset={()=>{if(!window.confirm("처음부터 다시 시작할까요?"))return;setPlayer(INIT_PLAYER);setWrongQueue([]);setStickers(0);setBadges([]);setDailyData({date:"",kingdoms:[],missionDone:false});setMissionHistory([]);setSessionHistory([]);setWrongHistory([]);localStorage.removeItem("sia_v4");}}/>}
        {screen==="battle"&&battle&&<BattleView player={player} battle={battle} wrongQueue={wrongQueue} onSelect={selectAnswer} onBack={()=>setScreen("map")} onRetry={()=>startBattle(battle.kingdom)}/>}
        {screen==="stickers"&&<StickerBook stickers={stickers} badges={badges} missionHistory={missionHistory} onBack={()=>setScreen("map")}/>}
        {screen==="admin"&&<AdminView sessionHistory={sessionHistory} wrongHistory={wrongHistory} missionHistory={missionHistory} player={player} stickers={stickers} badges={badges} onBack={()=>setScreen("map")}/>}
      </div>
    </div>
  );
}

/* ── 배경 데코 ───────────────────────────────────────────── */
function BgDeco(){
  return(<div style={{position:"fixed",inset:0,pointerEvents:"none",zIndex:0}}>{["✨","⭐","💫","🌸","💕","🌟","⭐","✨"].map((s,i)=>(<span key={i} style={{position:"absolute",fontSize:`${14+i%3*4}px`,left:`${8+i*12}%`,top:`${6+i*11}%`,opacity:.2,animation:`twinkle ${2.2+i*.35}s ease-in-out ${i*.4}s infinite`}}>{s}</span>))}</div>);
}

/* ── 미션 완료 팝업 ─────────────────────────────────────── */
function MissionCompletePopup({stickers,onClose}){
  return(
    <div style={{position:"fixed",inset:0,zIndex:100,display:"flex",alignItems:"center",justifyContent:"center",background:"rgba(0,0,0,.45)"}} onClick={onClose}>
      <div className="pop" style={{background:"white",borderRadius:28,padding:"32px 40px",textAlign:"center",maxWidth:320,boxShadow:"0 20px 60px rgba(0,0,0,.3)"}}>
        <div style={{fontSize:64,marginBottom:8,animation:"bounceU .7s ease-in-out infinite"}}>🌟</div>
        <h2 style={{fontFamily:"'Gaegu',cursive",fontSize:26,color:"#E8437A",margin:"0 0 6px"}}>1일 미션 완료!</h2>
        <p style={{color:"#8B6B8A",margin:"0 0 16px",fontSize:14}}>오늘 3개 왕국을 정복했어요!</p>
        <div className="stk-pop" style={{fontSize:40,marginBottom:12}}>{STICKER_SET[(stickers-1)%STICKER_SET.length]}</div>
        <p style={{fontWeight:700,color:"#7B5EA7",fontSize:16}}>스티커 획득! 총 {stickers}개 🎉</p>
        <p style={{color:"#B090B0",fontSize:12,marginTop:8}}>화면을 터치해서 닫기</p>
      </div>
    </div>
  );
}

/* ── 뱃지 팝업 ──────────────────────────────────────────── */
function BadgePopup({badge,onClose}){
  return(
    <div style={{position:"fixed",inset:0,zIndex:101,display:"flex",alignItems:"center",justifyContent:"center",background:"rgba(0,0,0,.55)"}} onClick={onClose}>
      <div className="pop" style={{background:badge.bg,borderRadius:28,padding:"36px 44px",textAlign:"center",maxWidth:300,boxShadow:`0 0 0 4px ${badge.color}60, 0 20px 60px rgba(0,0,0,.3)`,animation:"badgeGlow 1.5s ease-in-out infinite"}}>
        <div style={{fontSize:72,marginBottom:10}}>{badge.icon}</div>
        <h2 style={{fontFamily:"'Gaegu',cursive",fontSize:28,color:badge.color,margin:"0 0 6px"}}>{badge.name}</h2>
        <p style={{color:"#6B5070",margin:0,fontSize:14}}>새 뱃지를 획득했어요!</p>
        <p style={{color:"#B090B0",fontSize:12,marginTop:10}}>터치해서 닫기</p>
      </div>
    </div>
  );
}

/* ============================================================
   TITLE SCREEN
   ============================================================ */
function TitleScreen({player,stickers,badges,todayKingdoms,onStart}){
  const fresh=player.level===1&&player.stars===0;
  const topBadge=badges.length>0?BADGES.find(b=>b.id===badges[badges.length-1]):null;
  return(
    <div className="fup" style={S.centerCol}>
      <div className="flt" style={{fontSize:88,marginBottom:6}}>🧚‍♀️</div>
      <h1 style={{fontFamily:"'Gaegu',cursive",fontSize:"clamp(26px,6vw,44px)",color:"#C0306A",margin:"0 0 4px",textShadow:"2px 3px 0 #FFB3D1",lineHeight:1.2}}>
        시아의 마법 왕국<br/>대모험! ✨
      </h1>
      <p style={{color:"#9B6B8A",fontSize:13,margin:"0 0 16px"}}>초등 1~3학년 · 수학·국어·통합·한자 🎮</p>

      {!fresh&&(
        <div style={{...S.card,display:"flex",gap:18,marginBottom:16,flexWrap:"wrap",justifyContent:"center"}}>
          <Stat icon="⭐" label="별" val={player.stars}/>
          <Stat icon="🌸" label="스티커" val={stickers}/>
          <Stat icon="🏆" label="레벨" val={player.level}/>
          {topBadge&&<Stat icon={topBadge.icon} label="뱃지" val={topBadge.name.replace(" 요정","")}/>}
        </div>
      )}
      {todayKingdoms>0&&(
        <div style={{background:"linear-gradient(135deg,#FFF0F5,#F2EAFF)",borderRadius:14,padding:"8px 20px",marginBottom:14,fontSize:13,color:"#8B5E8A",fontWeight:600}}>
          🗺️ 오늘 {todayKingdoms}개 왕국 정복! {todayKingdoms>=MISSION_REQ?"✅ 미션 완료!":"(목표: "+MISSION_REQ+"개)"}
        </div>
      )}
      <Btn color="#E8437A" onClick={onStart}>🗺️ 모험 시작!</Btn>
      <p style={{color:"#C9A0C0",fontSize:11,marginTop:12}}>매 접속마다 새로운 문제 · 자동 저장 💾</p>
    </div>
  );
}

/* ============================================================
   MAP SCREEN
   ============================================================ */
function MapScreen({player,kingdoms,stickers,badges,todayKingdoms,onSelect,onStickers,onAdmin,onReset}){
  const main=kingdoms.filter(k=>k.id!=="rainbow");
  const rainbow=kingdoms.find(k=>k.id==="rainbow");
  const allDone=kingdoms.every(k=>player.completedKingdoms.includes(k.id));
  const topBadge=badges.length>0?BADGES.find(b=>b.id===badges[badges.length-1]):null;
  return(
    <div style={{maxWidth:520,margin:"0 auto",padding:"14px 14px 80px"}}>
      {/* HUD */}
      <div style={{...S.card,display:"flex",alignItems:"center",gap:12,marginBottom:12}}>
        <div className="flt" style={{fontSize:38,flexShrink:0}}>🧚‍♀️</div>
        <div style={{flex:1}}>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
            <span style={{fontWeight:700,color:"#6B2080",fontSize:14}}>
              시아 Lv.{player.level}
              {topBadge&&<span style={{marginLeft:6,fontSize:16}}>{topBadge.icon}</span>}
            </span>
            <span style={{fontSize:12,color:"#C090C0"}}>⭐{player.stars} 🌸{stickers}</span>
          </div>
          <div style={{display:"flex",gap:3,marginBottom:4}}>
            {Array.from({length:player.maxHp},(_,i)=>(<span key={i} style={{fontSize:14,animation:i<player.hp?"hbeat 1.6s ease-in-out infinite":"none",animationDelay:`${i*.15}s`}}>{i<player.hp?"❤️":"🖤"}</span>))}
          </div>
          <div style={{background:"#EDE0FF",borderRadius:10,height:6,overflow:"hidden"}}>
            <div style={{background:"linear-gradient(90deg,#C878FF,#9040C0)",height:"100%",width:`${(player.xp/player.xpToNext)*100}%`,borderRadius:10,transition:"width .5s"}}/>
          </div>
        </div>
      </div>

      {/* 일일 미션 배너 */}
      <DailyMissionBanner todayKingdoms={todayKingdoms}/>

      <h2 style={{textAlign:"center",fontFamily:"'Gaegu',cursive",fontSize:20,color:"#8040A0",margin:"0 0 11px",textShadow:"1px 2px 0 #F0C0E0"}}>🗺️ 마법 왕국 지도</h2>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:10}}>
        {main.map(k=>(<KCard key={k.id} k={k} done={player.completedKingdoms.includes(k.id)} onClick={()=>onSelect(k)}/>))}
      </div>
      {rainbow&&<KCard k={rainbow} done={player.completedKingdoms.includes(rainbow.id)} locked={rainbow.locked} onClick={()=>!rainbow.locked&&onSelect(rainbow)} wide/>}

      {allDone&&(
        <div className="pop" style={{background:"linear-gradient(135deg,#FFE8F0,#F0E0FF,#E0F0FF)",borderRadius:22,padding:18,textAlign:"center",marginTop:12}}>
          <div style={{fontSize:40,animation:"bounceU .8s ease-in-out infinite",marginBottom:4}}>🏆</div>
          <p style={{fontFamily:"'Gaegu',cursive",fontSize:18,color:"#7040A0",margin:0}}>모든 왕국 정복! 시아 최고! 🎉✨</p>
        </div>
      )}

      <div style={{textAlign:"center",marginTop:14}}>
        <button onClick={onReset} style={{background:"none",border:"1px solid #D0A0C0",borderRadius:20,padding:"6px 18px",color:"#A070A0",fontSize:12,cursor:"pointer"}}>🔄 처음부터</button>
      </div>

      {/* 하단 탭 바 */}
      <div style={{position:"fixed",bottom:0,left:0,right:0,background:"white",borderTop:"1px solid #EDE0FF",display:"flex",zIndex:50,boxShadow:"0 -4px 16px rgba(200,150,210,.2)"}}>
        {[["🗺️","지도",null],["🌸","스티커",onStickers],["📊","관리자",onAdmin]].map(([icon,label,fn])=>(
          <button key={label} onClick={fn||undefined} style={{flex:1,padding:"10px 0",background:"none",border:"none",cursor:fn?"pointer":"default",opacity:fn?1:.5,display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
            <span style={{fontSize:22}}>{icon}</span>
            <span style={{fontSize:10,color:"#9B6B9A",fontFamily:"'Noto Sans KR',sans-serif"}}>{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ── 일일 미션 배너 ──────────────────────────────────────── */
function DailyMissionBanner({todayKingdoms}){
  const pct=Math.min(todayKingdoms/MISSION_REQ*100,100);
  const done=todayKingdoms>=MISSION_REQ;
  return(
    <div style={{background:done?"linear-gradient(135deg,#DCFCE7,#BBF7D0)":"linear-gradient(135deg,#FFF0F5,#EDE0FF)",borderRadius:16,padding:"10px 16px",marginBottom:12,border:`1.5px solid ${done?"#22C55E":"#D8B4FE"}`}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:5}}>
        <span style={{fontWeight:700,fontSize:13,color:done?"#166534":"#7B5EA7"}}>
          {done?"✅ 오늘의 미션 완료!":"🎯 오늘의 미션"}
        </span>
        <span style={{fontSize:12,color:"#9B6B8A"}}>{todayKingdoms}/{MISSION_REQ} 왕국 → 🌸 스티커 1개</span>
      </div>
      <div style={{background:done?"#BBF7D0":"#E9D5FF",borderRadius:10,height:8,overflow:"hidden"}}>
        <div style={{background:done?"#22C55E":"linear-gradient(90deg,#C084FC,#7C3AED)",height:"100%",width:`${pct}%`,borderRadius:10,transition:"width .5s"}}/>
      </div>
    </div>
  );
}

function KCard({k,done,locked=false,onClick,wide=false}){
  const [hov,setHov]=useState(false);
  return(
    <div onClick={onClick} onMouseEnter={()=>setHov(true)} onMouseLeave={()=>setHov(false)}
      style={{background:locked?"#F5F0F8":done?`linear-gradient(135deg,${k.light},white)`:"white",borderRadius:22,cursor:locked?"not-allowed":"pointer",padding:wide?"13px 16px":"17px 12px",textAlign:wide?undefined:"center",display:wide?"flex":undefined,alignItems:wide?"center":undefined,gap:wide?14:undefined,boxShadow:hov&&!locked?`0 10px 28px ${k.color}40`:"0 3px 12px rgba(200,150,210,.2)",border:done?`2px solid ${k.color}70`:"2px solid transparent",transform:hov&&!locked?"translateY(-4px)":"translateY(0)",transition:"all .25s",opacity:locked?.6:1,position:"relative",overflow:"hidden"}}>
      {done&&<span style={{position:"absolute",top:7,right:9,fontSize:14}}>✅</span>}
      {locked&&<span style={{position:"absolute",top:7,right:9,fontSize:14}}>🔒</span>}
      <div style={{fontSize:wide?36:42,marginBottom:wide?0:4}}>{k.icon}</div>
      <div style={{textAlign:wide?"left":undefined,flex:wide?1:undefined}}>
        <div style={{fontWeight:700,fontSize:13,color:k.color,marginBottom:2}}>{k.name}</div>
        {!wide&&<div style={{fontSize:11,color:"#B090B0",marginBottom:4}}>{k.monster} {k.mname}</div>}
        <span style={{background:`${k.color}20`,borderRadius:12,padding:"2px 10px",fontSize:11,fontWeight:600,color:k.color}}>{k.subj}</span>
        {wide&&locked&&<div style={{fontSize:11,color:"#C090C0",marginTop:3}}>🌸⭐☁️🀄 4개 왕국을 먼저 정복하세요!</div>}
      </div>
    </div>
  );
}

/* ============================================================
   STICKER BOOK
   ============================================================ */
function StickerBook({stickers,badges,missionHistory,onBack}){
  const earnedBadges=BADGES.filter(b=>badges.includes(b.id));
  const nextBadge=BADGES.find(b=>!badges.includes(b.id));
  return(
    <div style={{maxWidth:520,margin:"0 auto",padding:"14px 14px 80px"}}>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16}}>
        <button onClick={onBack} style={{background:"none",border:"none",fontSize:22,cursor:"pointer"}}>⬅️</button>
        <h2 style={{fontFamily:"'Gaegu',cursive",fontSize:22,color:"#8040A0",margin:0}}>🌸 스티커 모음</h2>
      </div>

      {/* 스티커 카운터 */}
      <div style={{...S.card,textAlign:"center",marginBottom:14}}>
        <div style={{fontSize:48,marginBottom:4}}>🌸</div>
        <div style={{fontFamily:"'Gaegu',cursive",fontSize:32,color:"#E8437A",fontWeight:700}}>{stickers}개</div>
        <p style={{color:"#9B6B8A",margin:"4px 0 0",fontSize:13}}>매일 3개 왕국 정복 = 스티커 1개!</p>
        {nextBadge&&(
          <div style={{marginTop:10,background:`${nextBadge.bg}`,borderRadius:12,padding:"6px 14px",display:"inline-block"}}>
            <span style={{fontSize:13,color:nextBadge.color,fontWeight:700}}>
              {nextBadge.icon} {nextBadge.name}까지 {nextBadge.need-stickers}개 남음!
            </span>
          </div>
        )}
      </div>

      {/* 뱃지 */}
      <div style={{...S.card,marginBottom:14}}>
        <p style={{fontWeight:700,color:"#6B2080",margin:"0 0 10px",fontSize:14}}>🏅 획득한 뱃지</p>
        <div style={{display:"flex",flexWrap:"wrap",gap:10}}>
          {BADGES.map(b=>{
            const earned=badges.includes(b.id);
            return(
              <div key={b.id} style={{background:earned?b.bg:"#F5F5F5",borderRadius:14,padding:"10px 14px",textAlign:"center",opacity:earned?1:.4,border:earned?`2px solid ${b.color}40`:"2px solid #E0E0E0",flex:"1 0 calc(50% - 8px)"}}>
                <div style={{fontSize:32,marginBottom:2}}>{b.icon}</div>
                <div style={{fontSize:12,fontWeight:700,color:earned?b.color:"#9E9E9E"}}>{b.name}</div>
                <div style={{fontSize:11,color:"#B0B0B0"}}>{b.need}개 달성</div>
                {earned&&<div style={{fontSize:11,color:"#22C55E",marginTop:2}}>✅ 획득!</div>}
              </div>
            );
          })}
        </div>
      </div>

      {/* 스티커 그리드 */}
      <div style={{...S.card,marginBottom:14}}>
        <p style={{fontWeight:700,color:"#6B2080",margin:"0 0 10px",fontSize:14}}>🌸 내 스티커 모음</p>
        {stickers===0?(
          <p style={{color:"#B090B0",textAlign:"center",padding:"20px 0",fontSize:13}}>아직 스티커가 없어요.<br/>오늘 3개 왕국을 정복해봐요!</p>
        ):(
          <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:8}}>
            {Array.from({length:stickers},(_,i)=>(
              <div key={i} className="pop" style={{textAlign:"center",fontSize:28,background:"#FFF0F8",borderRadius:12,padding:"8px 0",animationDelay:`${i*.04}s`}}>
                {STICKER_SET[i%STICKER_SET.length]}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 미션 히스토리 */}
      {missionHistory.length>0&&(
        <div style={{...S.card}}>
          <p style={{fontWeight:700,color:"#6B2080",margin:"0 0 10px",fontSize:14}}>📅 미션 기록 (최근 {Math.min(missionHistory.length,14)}일)</p>
          {[...missionHistory].reverse().slice(0,14).map((m,i)=>(
            <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"7px 0",borderBottom:i<missionHistory.length-1?"1px solid #F0E8FF":"none"}}>
              <span style={{fontSize:12,color:"#6B5070"}}>{m.date}</span>
              <span style={{fontSize:12,color:"#8B6B8A"}}>{m.kingdoms}개 왕국 정복</span>
              <span style={{fontSize:16}}>{m.sticker?STICKER_SET[missionHistory.indexOf(m)%STICKER_SET.length]:"—"}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================================================
   ADMIN VIEW
   ============================================================ */
function AdminView({sessionHistory,wrongHistory,missionHistory,player,stickers,badges,onBack}){
  const [pin,setPin]=useState("");
  const [auth,setAuth]=useState(false);
  const [tab,setTab]=useState("overview"); // overview|wrong|sessions|daily

  if(!auth){
    return(
      <div style={S.centerCol}>
        <div style={{fontSize:48,marginBottom:12}}>🔐</div>
        <h2 style={{fontFamily:"'Gaegu',cursive",fontSize:24,color:"#6B2080",margin:"0 0 8px"}}>관리자 로그인</h2>
        <p style={{color:"#9B6B8A",fontSize:13,marginBottom:20}}>PIN 번호를 입력하세요</p>
        <input type="password" value={pin} onChange={e=>setPin(e.target.value)} maxLength={4}
          placeholder="0000" style={{fontSize:24,textAlign:"center",width:120,padding:"10px",borderRadius:12,border:"2px solid #D8B4FE",outline:"none",fontFamily:"monospace",letterSpacing:6,marginBottom:12}}/>
        <div style={{display:"flex",gap:10}}>
          <Btn color="#7B5EA7" onClick={()=>{if(pin===ADMIN_PIN)setAuth(true);else{setPin("");alert("PIN이 틀렸어요!");}}}>확인</Btn>
          <Btn color="#9E9E9E" onClick={onBack}>취소</Btn>
        </div>
        <p style={{color:"#C0B0C0",fontSize:11,marginTop:14}}>기본 PIN: {ADMIN_PIN}</p>
      </div>
    );
  }

  // 통계 계산
  const totalSessions=sessionHistory.length;
  const avgAccuracy=totalSessions>0?Math.round(sessionHistory.reduce((s,h)=>s+h.accuracy,0)/totalSessions):0;
  const totalWrong=wrongHistory.length;
  const wrongBySubj=wrongHistory.reduce((acc,w)=>{acc[w.subj]=(acc[w.subj]||0)+1;return acc;},{});
  const recentSessions=[...sessionHistory].reverse().slice(0,15);
  const recentWrong=[...wrongHistory].reverse().slice(0,30);

  const TABS=[["📊","개요","overview"],["❌","오답","wrong"],["📋","세션","sessions"],["📅","미션","daily"]];

  return(
    <div style={{maxWidth:540,margin:"0 auto",padding:"14px 14px 80px",background:"#FAFAFA",minHeight:"100vh"}}>
      {/* 헤더 */}
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
        <button onClick={onBack} style={{background:"none",border:"none",fontSize:20,cursor:"pointer"}}>⬅️</button>
        <h2 style={{margin:0,fontSize:18,fontWeight:700,color:"#333"}}>📊 관리자 대시보드</h2>
        <span style={{marginLeft:"auto",fontSize:11,color:"#999"}}>PIN: ••••</span>
      </div>

      {/* 탭 */}
      <div style={{display:"flex",gap:6,marginBottom:14,background:"white",borderRadius:14,padding:4,boxShadow:"0 2px 8px rgba(0,0,0,.08)"}}>
        {TABS.map(([icon,label,id])=>(
          <button key={id} onClick={()=>setTab(id)} style={{flex:1,padding:"7px 0",borderRadius:10,border:"none",cursor:"pointer",fontWeight:600,fontSize:12,background:tab===id?"#7B5EA7":"transparent",color:tab===id?"white":"#666",fontFamily:"'Noto Sans KR',sans-serif",transition:"all .2s"}}>
            {icon} {label}
          </button>
        ))}
      </div>

      {/* 개요 탭 */}
      {tab==="overview"&&(
        <div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14}}>
            {[["🎮","총 세션",totalSessions+"회"],["🎯","평균 정답률",avgAccuracy+"%"],["❌","누적 오답",totalWrong+"개"],["🌸","스티커",stickers+"개"],["🏆","레벨","Lv."+player.level],["🏅","뱃지",badges.length+"개"]].map(([icon,label,val])=>(
              <div key={label} style={{background:"white",borderRadius:16,padding:"14px",boxShadow:"0 2px 8px rgba(0,0,0,.07)"}}>
                <div style={{fontSize:22,marginBottom:4}}>{icon}</div>
                <div style={{fontSize:20,fontWeight:700,color:"#333"}}>{val}</div>
                <div style={{fontSize:11,color:"#888"}}>{label}</div>
              </div>
            ))}
          </div>
          {/* 과목별 오답 현황 */}
          <div style={{background:"white",borderRadius:16,padding:16,boxShadow:"0 2px 8px rgba(0,0,0,.07)",marginBottom:14}}>
            <p style={{fontWeight:700,color:"#333",margin:"0 0 12px",fontSize:14}}>📚 과목별 오답 현황</p>
            {Object.entries(wrongBySubj).sort((a,b)=>b[1]-a[1]).map(([subj,cnt])=>(
              <div key={subj} style={{marginBottom:10}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
                  <span style={{fontSize:13,fontWeight:600,color:"#555"}}>{subj}</span>
                  <span style={{fontSize:13,color:"#888"}}>{cnt}개</span>
                </div>
                <div style={{background:"#F0F0F0",borderRadius:6,height:8}}>
                  <div style={{background:"#EF4444",borderRadius:6,height:"100%",width:`${Math.min(cnt/Math.max(totalWrong,1)*100*4,100)}%`,transition:"width .5s"}}/>
                </div>
              </div>
            ))}
            {totalWrong===0&&<p style={{color:"#999",textAlign:"center",padding:"16px 0",fontSize:13}}>오답 기록이 없어요! 🎉</p>}
          </div>
          {/* 획득 뱃지 */}
          {badges.length>0&&(
            <div style={{background:"white",borderRadius:16,padding:16,boxShadow:"0 2px 8px rgba(0,0,0,.07)"}}>
              <p style={{fontWeight:700,color:"#333",margin:"0 0 10px",fontSize:14}}>🏅 획득 뱃지</p>
              <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
                {BADGES.filter(b=>badges.includes(b.id)).map(b=>(
                  <span key={b.id} style={{background:b.bg,borderRadius:10,padding:"6px 12px",fontSize:13,color:b.color,fontWeight:700}}>{b.icon} {b.name}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 오답 탭 */}
      {tab==="wrong"&&(
        <div>
          <p style={{color:"#666",fontSize:13,marginBottom:12}}>최근 오답 {recentWrong.length}개 (총 {totalWrong}개)</p>
          {recentWrong.length===0?<p style={{textAlign:"center",color:"#999",padding:"40px 0"}}>오답 기록이 없어요! 🎉</p>:
            recentWrong.map((w,i)=>(
              <div key={i} style={{background:"white",borderRadius:14,padding:"12px 14px",marginBottom:8,boxShadow:"0 2px 6px rgba(0,0,0,.06)"}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                  <span style={{fontSize:11,background:"#FEE2E2",color:"#EF4444",borderRadius:8,padding:"2px 8px",fontWeight:600}}>{w.subj}</span>
                  <span style={{fontSize:11,color:"#999"}}>{w.date?.slice(0,10)} | {w.kingdom}</span>
                </div>
                <div style={{fontSize:13,color:"#333",marginBottom:3,whiteSpace:"pre-wrap"}}>❓ {w.q?.replace(/\n/g," ")}</div>
                <div style={{fontSize:13,color:"#22C55E",fontWeight:700}}>✅ 정답: {w.a}</div>
                <div style={{fontSize:11,color:"#9B6B9A",marginTop:3}}>{w.diff}</div>
              </div>
            ))
          }
        </div>
      )}

      {/* 세션 탭 */}
      {tab==="sessions"&&(
        <div>
          <p style={{color:"#666",fontSize:13,marginBottom:12}}>최근 세션 {recentSessions.length}개</p>
          {recentSessions.length===0?<p style={{textAlign:"center",color:"#999",padding:"40px 0"}}>세션 기록이 없어요</p>:
            recentSessions.map((s,i)=>(
              <div key={i} style={{background:"white",borderRadius:14,padding:"12px 14px",marginBottom:8,boxShadow:"0 2px 6px rgba(0,0,0,.06)"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
                  <span style={{fontWeight:700,fontSize:14,color:"#333"}}>{s.kingdom}</span>
                  <span style={{fontSize:12,color:"#999"}}>{s.date?.slice(0,10)}</span>
                </div>
                <div style={{display:"flex",gap:12,marginBottom:6}}>
                  <span style={{fontSize:13,color:s.accuracy>=60?"#22C55E":"#EF4444",fontWeight:700}}>정답률 {s.accuracy}%</span>
                  <span style={{fontSize:13,color:"#666"}}>{s.score}/{s.totalQs}개 정답</span>
                  <span style={{fontSize:12,color:"#888"}}>{s.diff}</span>
                </div>
                {s.wrongs?.length>0&&(
                  <div style={{background:"#FFF5F5",borderRadius:8,padding:"6px 10px"}}>
                    <span style={{fontSize:11,color:"#EF4444",fontWeight:600}}>틀린 문제: </span>
                    {s.wrongs.map((w,j)=>(
                      <span key={j} style={{fontSize:11,color:"#666"}}>{w.q?.replace(/\n/g," ")} → {w.a}{j<s.wrongs.length-1?" / ":""}</span>
                    ))}
                  </div>
                )}
              </div>
            ))
          }
        </div>
      )}

      {/* 일일 미션 탭 */}
      {tab==="daily"&&(
        <div>
          <p style={{color:"#666",fontSize:13,marginBottom:12}}>일일 미션 기록 (최근 {missionHistory.length}일)</p>
          {missionHistory.length===0?<p style={{textAlign:"center",color:"#999",padding:"40px 0"}}>미션 기록이 없어요</p>:
            [...missionHistory].reverse().map((m,i)=>(
              <div key={i} style={{background:"white",borderRadius:14,padding:"12px 16px",marginBottom:8,boxShadow:"0 2px 6px rgba(0,0,0,.06)",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div>
                  <div style={{fontWeight:600,fontSize:13,color:"#333"}}>{m.date}</div>
                  <div style={{fontSize:12,color:"#888",marginTop:2}}>왕국 {m.kingdoms}개 정복</div>
                </div>
                <div style={{textAlign:"right"}}>
                  {m.sticker?(
                    <div>
                      <div style={{fontSize:22}}>{STICKER_SET[i%STICKER_SET.length]}</div>
                      <div style={{fontSize:11,color:"#22C55E",fontWeight:600}}>스티커 획득!</div>
                    </div>
                  ):<span style={{fontSize:12,color:"#999"}}>미달성</span>}
                </div>
              </div>
            ))
          }
          {/* 스티커 합계 */}
          <div style={{background:"linear-gradient(135deg,#FFF0F5,#EDE0FF)",borderRadius:14,padding:"14px 16px",textAlign:"center",marginTop:10}}>
            <span style={{fontWeight:700,color:"#7B5EA7",fontSize:15}}>총 획득 스티커: 🌸 {stickers}개</span>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   BATTLE VIEW
   ============================================================ */
function BattleView({player,battle,wrongQueue,onSelect,onBack,onRetry}){
  const{kingdom,qNum,score,diff,q,choices,selected,correct,effect,res,diffMsg}=battle;
  const dColor=DIFF.colors[diff],dName=DIFF.names[diff];

  if(res==="win")return(<ResultScreen icon="🏆" title={`${kingdom.icon} ${kingdom.name} 정복!`} titleColor="#C0306A" sub={`정답 ${score}/${CFG.totalQs}개 ⭐`} badge={`마지막 난이도: ${dName}`} stats={[["⭐","별",player.stars],["🌸","스티커","기록중"],["❤️","HP",`${player.hp}/${player.maxHp}`]]} onBack={onBack} onRetry={onRetry} bounce/>);
  if(res==="lose"||res==="gameover")return(<ResultScreen icon={res==="gameover"?"💔":"😢"} title={res==="gameover"?"HP가 다 떨어졌어요!":"다시 도전해봐요! 💪"} titleColor="#EF4444" sub={`정답 ${score}/${qNum}개`} wrongQueue={wrongQueue} onBack={onBack} onRetry={onRetry}/>);
  if(!q)return null;

  return(
    <div style={{maxWidth:480,margin:"0 auto",padding:14,minHeight:"100vh",display:"flex",flexDirection:"column"}}>
      <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
        <button onClick={onBack} style={{background:"none",border:"none",fontSize:20,cursor:"pointer",padding:"4px 8px"}}>⬅️</button>
        <div style={{flex:1}}>
          <div style={{display:"flex",justifyContent:"space-between"}}>
            <span style={{fontWeight:700,color:kingdom.color,fontSize:13}}>{kingdom.icon} {kingdom.name}</span>
            <span style={{fontSize:12,color:"#9B6B8A",fontWeight:600}}>{score}✅ {qNum-score}❌ | {qNum+1}/{CFG.totalQs}번째</span>
          </div>
          <div style={{display:"flex",gap:4,marginTop:4}}>
            {Array.from({length:CFG.totalQs},(_,i)=>(<div key={i} style={{flex:1,height:5,borderRadius:3,background:i<qNum?kingdom.color:"#E0D0E8",transition:"background .3s"}}/>))}
          </div>
        </div>
        <div style={{display:"flex",gap:2}}>
          {Array.from({length:player.maxHp},(_,i)=>(<span key={i} style={{fontSize:13}}>{i<player.hp?"❤️":"🖤"}</span>))}
        </div>
      </div>

      {diffMsg&&(<div className="sli" style={{background:diffMsg.up?"linear-gradient(135deg,#FFF8E0,#FFE88A)":"linear-gradient(135deg,#E8F4FF,#B8DBFF)",borderRadius:14,padding:"8px 16px",textAlign:"center",marginBottom:9,border:`1px solid ${diffMsg.up?"#FFD700":"#88BBFF"}`,fontSize:13,fontWeight:700,color:diffMsg.up?"#B07700":"#2255AA",animation:"bump .4s ease-out"}}>{diffMsg.text}</div>)}
      {q.fromWrong&&(<div style={{background:"#FFF8E0",border:"1px solid #FFD700",borderRadius:12,padding:"6px 14px",textAlign:"center",marginBottom:8,fontSize:12,color:"#B07700",fontWeight:700}}>📝 복습 문제예요! 다시 한번 풀어봐요</div>)}

      <div style={{background:`linear-gradient(135deg,${kingdom.light},white)`,borderRadius:24,padding:"14px 18px",textAlign:"center",marginBottom:10,boxShadow:"0 4px 16px rgba(200,150,210,.2)",position:"relative",overflow:"hidden",minHeight:110}}>
        {effect==="correct"&&(<div style={{position:"absolute",inset:0,pointerEvents:"none"}}>{["✨","⭐","💫","🌟","✨"].map((s,i)=>(<span key={i} style={{position:"absolute",fontSize:22,animation:"sparkle .9s ease-out forwards",animationDelay:`${i*.09}s`,left:`${12+i*17}%`,top:`${18+i%2*38}%`}}>{s}</span>))}</div>)}
        <div className={effect==="wrong"?"shk":effect==="correct"?"bnc":"flt"} style={{fontSize:56,display:"inline-block",marginBottom:3}}>{effect==="correct"?"🌟":effect==="wrong"?"💥":kingdom.monster}</div>
        <div style={{fontSize:11,color:"#8B6B8A",fontWeight:600,marginBottom:4}}>{kingdom.mname}</div>
        <div style={{display:"flex",justifyContent:"center",gap:6,flexWrap:"wrap"}}>
          <span style={{background:`${dColor}20`,borderRadius:12,padding:"2px 10px",fontSize:11,color:dColor,fontWeight:700}}>{dName}</span>
          <span style={{background:"#F3F0FF",borderRadius:12,padding:"2px 10px",fontSize:11,color:"#7B5EA7",fontWeight:700}}>{q.subj}{q.passage?" · 독해":""}</span>
        </div>
      </div>

      {q.passage&&(<div style={{background:"#FFFBF0",border:"1.5px solid #FFD97D",borderRadius:18,padding:"11px 15px",marginBottom:10,fontSize:"clamp(12px,3vw,14px)",color:"#5A4010",lineHeight:1.75,whiteSpace:"pre-line"}}>📖 {q.passage}</div>)}

      <div className="pop" key={`${q.q}__${qNum}`} style={{...S.card,textAlign:"center",marginBottom:10}}>
        <div style={{fontSize:"clamp(16px,4vw,21px)",fontWeight:700,color:"#3A1060",lineHeight:1.6,whiteSpace:"pre-line"}}>{q.q}</div>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
        {(choices||[]).map((ch,i)=>{
          const isAns=ch===q.a,isPick=ch===selected;
          let bg="white",border="2px solid #E8D0F0",color="#3A1060";
          if(selected!==null){if(isAns){bg="#DCFCE7";border="2px solid #22C55E";color="#166534";}else if(isPick){bg="#FEE2E2";border="2px solid #EF4444";color="#991B1B";}}
          return(<button key={i} onClick={()=>onSelect(ch)} style={{background:bg,border,borderRadius:16,padding:"11px 10px",fontSize:"clamp(12px,3.1vw,14px)",fontWeight:600,color,cursor:selected?"default":"pointer",transition:"all .2s",fontFamily:"'Noto Sans KR',sans-serif",lineHeight:1.35,boxShadow:selected?"none":"0 2px 8px rgba(200,150,210,.15)",minHeight:50,whiteSpace:"pre-line"}} onMouseEnter={e=>{if(!selected)e.currentTarget.style.transform="scale(1.04)";}} onMouseLeave={e=>{e.currentTarget.style.transform="scale(1)";}}>
            {selected!==null&&isAns?"✅ ":selected!==null&&isPick&&!isAns?"❌ ":""}{ch}
          </button>);
        })}
      </div>

      {selected&&(<div className="fup" style={{textAlign:"center",marginTop:11,padding:"10px 16px",background:correct?"#DCFCE7":"#FEE2E2",borderRadius:16}}>
        {correct?<p style={{color:"#166534",fontWeight:700,margin:0,fontSize:14}}>🎉 정답! +{DIFF.pts[diff]}점!</p>:<p style={{color:"#991B1B",fontWeight:700,margin:0,fontSize:13}}>😅 정답은 "{q.a}"이에요!</p>}
      </div>)}
    </div>
  );
}

function ResultScreen({icon,title,titleColor,sub,badge,stats,wrongQueue,onBack,onRetry,bounce}){
  return(
    <div className="fup" style={{...S.centerCol,maxWidth:440,margin:"0 auto"}}>
      <div style={{fontSize:76,marginBottom:10,animation:bounce?"bounceU .8s ease-in-out infinite":"floatY 3s ease-in-out infinite"}}>{icon}</div>
      <h2 style={{fontFamily:"'Gaegu',cursive",fontSize:27,color:titleColor,margin:"0 0 6px"}}>{title}</h2>
      <p style={{color:"#9B6B8A",marginBottom:badge?2:14}}>{sub}</p>
      {badge&&<p style={{color:"#B0A0B0",fontSize:12,marginBottom:14}}>{badge}</p>}
      {stats&&(<div style={{...S.card,display:"flex",gap:22,marginBottom:20}}>{stats.map(([icon,label,val])=><Stat key={label} icon={icon} label={label} val={val}/>)}</div>)}
      {wrongQueue?.length>0&&(
        <div style={{...S.card,maxWidth:340,width:"100%",textAlign:"left",marginBottom:16}}>
          <p style={{fontWeight:700,color:"#6B2080",margin:"0 0 6px",fontSize:13}}>📝 복습 대기 ({wrongQueue.length}개)</p>
          {wrongQueue.slice(0,3).map((w,i)=>(<div key={i} style={{background:"#FFF0F5",borderRadius:10,padding:"6px 12px",marginBottom:5,fontSize:12}}><div style={{color:"#8B4060"}}>❓ {w.q?.replace(/\n/g," ")}</div><div style={{color:"#D63080",fontWeight:700,marginTop:2}}>✅ {w.a}</div></div>))}
        </div>
      )}
      <div style={{display:"flex",gap:10}}>
        <Btn color="#7B5EA7" onClick={onBack}>🗺️ 지도로</Btn>
        <Btn color="#E8437A" onClick={onRetry}>{bounce?"🔄 다시":"💪 다시 도전!"}</Btn>
      </div>
    </div>
  );
}

/* ── 공통 컴포넌트 ──────────────────────────────────────────── */
function Stat({icon,label,val}){return(<div style={{textAlign:"center"}}><div style={{fontSize:20}}>{icon}</div><div style={{fontSize:16,fontWeight:700,color:"#4A2060"}}>{val}</div><div style={{fontSize:10,color:"#9B6B9A"}}>{label}</div></div>);}
function Btn({color,onClick,children}){const[hov,setHov]=useState(false);return(<button onClick={onClick} onMouseEnter={()=>setHov(true)} onMouseLeave={()=>setHov(false)} style={{background:`linear-gradient(135deg,${color},${color}BB)`,color:"white",border:"none",borderRadius:28,padding:"12px 24px",fontSize:14,fontWeight:700,cursor:"pointer",boxShadow:`0 4px 14px ${color}55`,fontFamily:"'Noto Sans KR',sans-serif",transform:hov?"scale(1.05)":"scale(1)",transition:"transform .15s"}}>{children}</button>);}
const S={
  centerCol:{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",minHeight:"100vh",padding:24,textAlign:"center"},
  card:{background:"white",borderRadius:22,padding:"14px 18px",boxShadow:"0 4px 20px rgba(200,150,210,.22)"},
};
