import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('シードデータの投入を開始...');

  // 診断カテゴリの作成
  const categories = [
    { name: '経営・事業計画', displayOrder: 1, description: '経営理念・ビジョン・中期計画の整備状況' },
    { name: '評価制度', displayOrder: 2, description: '人事評価の仕組みと運用状況' },
    { name: '労務・法務', displayOrder: 3, description: '就業規則・労働時間管理・法令遵守' },
    { name: '教育・育成', displayOrder: 4, description: '人材育成プログラムの整備状況' },
    { name: '定着', displayOrder: 5, description: '従業員エンゲージメントと離職対策' },
    { name: '母集団形成', displayOrder: 6, description: '採用ブランディングと候補者プール' },
    { name: '採用', displayOrder: 7, description: '採用プロセスの整備と効率化' },
  ];

  for (const cat of categories) {
    await prisma.diagnosisCategory.upsert({
      where: { id: cat.name },
      update: {},
      create: cat,
    });
  }

  // 各カテゴリに質問を追加
  const createdCategories = await prisma.diagnosisCategory.findMany({ orderBy: { displayOrder: 'asc' } });

  const questionsByCategory: Record<string, { text: string; displayOrder: number }[]> = {
    '経営・事業計画': [
      { text: '経営理念・ビジョンが全社員に浸透していますか？', displayOrder: 1 },
      { text: '中期経営計画（3〜5年）が策定・共有されていますか？', displayOrder: 2 },
      { text: '人事戦略が経営戦略と連動して策定されていますか？', displayOrder: 3 },
      { text: '人員計画（採用・育成・配置）が経営計画に基づいていますか？', displayOrder: 4 },
    ],
    '評価制度': [
      { text: '評価基準（行動指針・スキル基準等）が明確に定義されていますか？', displayOrder: 1 },
      { text: '評価結果が処遇（給与・賞与・昇進）に適切に反映されていますか？', displayOrder: 2 },
      { text: '評価者訓練（キャリブレーション等）が定期的に実施されていますか？', displayOrder: 3 },
      { text: '評価に対する社員の納得度・透明性が確保されていますか？', displayOrder: 4 },
    ],
    '労務・法務': [
      { text: '就業規則が最新の法律・判例に対応していますか？', displayOrder: 1 },
      { text: '労働時間の管理（残業・休日労働等）が適切に行われていますか？', displayOrder: 2 },
      { text: 'ハラスメント防止（相談窓口・研修等）の取り組みが十分ですか？', displayOrder: 3 },
      { text: '安全衛生管理（ストレスチェック・産業医等）が整備されていますか？', displayOrder: 4 },
    ],
    '教育・育成': [
      { text: '年間教育計画が策定・実施されていますか？', displayOrder: 1 },
      { text: 'OJT・OFF-JTが体系的に実施されていますか？', displayOrder: 2 },
      { text: '管理職向けの育成プログラム（マネジメント研修等）がありますか？', displayOrder: 3 },
      { text: 'キャリアパス・等級制度が明確に整備されていますか？', displayOrder: 4 },
    ],
    '定着': [
      { text: '従業員エンゲージメント（満足度・帰属意識）の把握ができていますか？', displayOrder: 1 },
      { text: '退職理由の分析・対策が定期的に実施されていますか？', displayOrder: 2 },
      { text: 'ウェルビーイング（働きがい・健康）の向上施策がありますか？', displayOrder: 3 },
    ],
    '母集団形成': [
      { text: '採用ブランディング（会社の魅力発信）が積極的に行われていますか？', displayOrder: 1 },
      { text: 'SNS・オウンドメディアによる採用広報を実施していますか？', displayOrder: 2 },
      { text: 'リファラル採用（社員紹介）の仕組みがありますか？', displayOrder: 3 },
    ],
    '採用': [
      { text: '採用計画が経営計画・人員計画と連動していますか？', displayOrder: 1 },
      { text: '採用基準（求める人物像・スキル）が明確に設定されていますか？', displayOrder: 2 },
      { text: '採用後の定着率（1年・3年）を把握・分析していますか？', displayOrder: 3 },
      { text: '採用プロセス（選考フロー・面接官訓練）が整備されていますか？', displayOrder: 4 },
    ],
  };

  for (const category of createdCategories) {
    const questions = questionsByCategory[category.name] || [];
    for (const q of questions) {
      await prisma.diagnosisQuestion.create({
        data: {
          categoryId: category.id,
          text: q.text,
          inputType: 'SCALE',
          displayOrder: q.displayOrder,
        },
      });
    }
  }

  console.log('✅ 診断カテゴリ・質問のシード完了');
  console.log('シードデータの投入が完了しました');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
