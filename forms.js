"use strict";

// Text editions of the forms distributed by MHLW. Section headings are shortened
// for navigation. Each support item includes its original stem and addressee.
// Source: https://kokoro.mhlw.go.jp/etc/pdf/stress-check_80_j.pdf
// A–D: 労働省「作業関連疾患の予防に関する研究」ストレス測定研究グループ（2000）.
// E–H: 川上憲人（研究代表者）「労働者のメンタルヘルス不調の第一次予防の
// 浸透手法に関する調査研究」平成23年度総括・分担研究報告書（2012）.
// New BJSQ terms: https://mental.m.u-tokyo.ac.jp/contact
// Scoring example 1: https://www.mhlw.go.jp/content/11300000/001671531.pdf#page=199

const FORM_PDFS = Object.freeze({
  ja: "https://www.mhlw.go.jp/content/11300000/stress-check_j.pdf",
  en: "https://www.mhlw.go.jp/content/000821252.pdf",
  zh: "https://www.mhlw.go.jp/content/000821253.pdf",
  vi: "https://www.mhlw.go.jp/content/000821257.pdf",
  tl: "https://www.mhlw.go.jp/content/000821258.pdf",
  ne: "https://www.mhlw.go.jp/content/000821259.pdf",
  fa: "https://www.mhlw.go.jp/content/000821260.pdf",
  pt: "https://www.mhlw.go.jp/content/000821261.pdf",
  my: "https://www.mhlw.go.jp/content/000821262.pdf",
  es: "https://www.mhlw.go.jp/content/000821263.pdf",
  id: "https://www.mhlw.go.jp/content/001512124.pdf",
  ja80: "https://kokoro.mhlw.go.jp/etc/pdf/stress-check_80_j.pdf",
  en80: "https://kokoro.mhlw.go.jp/etc/pdf/stress-check_80_e.pdf"
});

const FORM_CHOICES = {
  agreement: ["そうだ", "まあそうだ", "ややちがう", "ちがう"],
  frequency: ["ほとんどなかった", "ときどきあった", "しばしばあった", "ほとんどいつもあった"],
  support: ["非常に", "かなり", "多少", "全くない"],
  satisfaction: ["満足", "まあ満足", "やや不満足", "不満足"]
};

function buildFormSection(key, title, choices, prompts) {
  return { key, title, items: prompts.map(prompt => ({ prompt, choices })) };
}

const FORM_SECTIONS = [
  buildFormSection("A", "あなたの仕事について", FORM_CHOICES.agreement, [
    "非常にたくさんの仕事をしなければならない",
    "時間内に仕事が処理しきれない",
    "一生懸命働かなければならない",
    "かなり注意を集中する必要がある",
    "高度の知識や技術が必要なむずかしい仕事だ",
    "勤務時間中はいつも仕事のことを考えていなければならない",
    "からだを大変よく使う仕事だ",
    "自分のペースで仕事ができる",
    "自分で仕事の順番・やり方を決めることができる",
    "職場の仕事の方針に自分の意見を反映できる",
    "自分の技能や知識を仕事で使うことが少ない",
    "私の部署内で意見のくい違いがある",
    "私の部署と他の部署とはうまが合わない",
    "私の職場の雰囲気は友好的である",
    "私の職場の作業環境（騒音、照明、温度、換気など）はよくない",
    "仕事の内容は自分にあっている",
    "働きがいのある仕事だ"
  ]),
  buildFormSection("B", "最近1か月間のあなたの状態について", FORM_CHOICES.frequency, [
    "活気がわいてくる",
    "元気がいっぱいだ",
    "生き生きする",
    "怒りを感じる",
    "内心腹立たしい",
    "イライラしている",
    "ひどく疲れた",
    "へとへとだ",
    "だるい",
    "気がはりつめている",
    "不安だ",
    "落着かない",
    "ゆううつだ",
    "何をするのも面倒だ",
    "物事に集中できない",
    "気分が晴れない",
    "仕事が手につかない",
    "悲しいと感じる",
    "めまいがする",
    "体のふしぶしが痛む",
    "頭が重かったり頭痛がする",
    "首筋や肩がこる",
    "腰が痛い",
    "目が疲れる",
    "動悸や息切れがする",
    "胃腸の具合が悪い",
    "食欲がない",
    "便秘や下痢をする",
    "よく眠れない"
  ]),
  buildFormSection("C", "あなたの周りの方々について", FORM_CHOICES.support, [
    "次の人たちはどのくらい気軽に話ができますか？　上司",
    "次の人たちはどのくらい気軽に話ができますか？　職場の同僚",
    "次の人たちはどのくらい気軽に話ができますか？　配偶者、家族、友人等",
    "あなたが困った時、次の人たちはどのくらい頼りになりますか？　上司",
    "あなたが困った時、次の人たちはどのくらい頼りになりますか？　職場の同僚",
    "あなたが困った時、次の人たちはどのくらい頼りになりますか？　配偶者、家族、友人等",
    "あなたの個人的な問題を相談したら、次の人たちはどのくらいきいてくれますか？　上司",
    "あなたの個人的な問題を相談したら、次の人たちはどのくらいきいてくれますか？　職場の同僚",
    "あなたの個人的な問題を相談したら、次の人たちはどのくらいきいてくれますか？　配偶者、家族、友人等"
  ]),
  buildFormSection("D", "満足度について", FORM_CHOICES.satisfaction, [
    "仕事に満足だ",
    "家庭生活に満足だ"
  ]),
  buildFormSection("E", "あなた自身のお仕事について", FORM_CHOICES.agreement, [
    "感情面で負担になる仕事だ",
    "複数の人からお互いに矛盾したことを要求される",
    "自分の職務や責任が何であるか分かっている",
    "仕事で自分の長所をのばす機会がある"
  ]),
  buildFormSection("F", "あなたが働いている職場について", FORM_CHOICES.agreement, [
    "自分の仕事に見合う給料やボーナスをもらっている",
    "私は上司からふさわしい評価を受けている",
    "職を失う恐れがある",
    "上司は、部下が能力を伸ばす機会を持てるように、取り計らってくれる",
    "上司は誠実な態度で対応してくれる",
    "努力して仕事をすれば、ほめてもらえる",
    "失敗しても挽回(ばんかい)するチャンスがある職場だ"
  ]),
  buildFormSection("G", "あなたの働いている会社や組織について", FORM_CHOICES.agreement, [
    "経営層からの情報は信頼できる",
    "職場や仕事で変化があるときには、従業員の意見が聞かれている",
    "一人ひとりの価値観を大事にしてくれる職場だ",
    "人事評価の結果について十分な説明がなされている",
    "職場では、（正規、非正規、アルバイトなど）いろいろな立場の人が職場の一員として尊重されている",
    "意欲を引き出したり、キャリアに役立つ教育が行われている",
    "仕事のことを考えているため自分の生活を充実させられない",
    "仕事でエネルギーをもらうことで、自分の生活がさらに充実している"
  ]),
  buildFormSection("H", "あなたのお仕事の状況や成果について", FORM_CHOICES.agreement, [
    "職場で自分がいじめにあっている (セクハラ、パワハラを含む)",
    "私たちの職場では、お互いに理解し認め合っている",
    "仕事をしていると、活力がみなぎるように感じる",
    "自分の仕事に誇りを感じる"
  ])
];
