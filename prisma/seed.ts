import { PrismaClient } from '@prisma/client';
import { cities } from './seed-data';

const prisma = new PrismaClient();
const BASE = (process.env.PUBLIC_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');

/** 分类 -> 本地占位封面图（server/public/covers） */
const COVER_MAP: Record<string, string> = {
  '山水': 'shanshui.jpg',
  '古镇': 'guzhen.jpg',
  '海岛': 'haidao.jpg',
  '城市地标': 'dibiao.jpg',
  '历史古迹': 'guji.jpg',
  '园林': 'yuanlin.jpg',
  '雪山大漠': 'xueshan.jpg',
  '主题乐园': 'leyuan.jpg',
};

function coverOf(category: string): string {
  return `${BASE}/static/covers/${COVER_MAP[category] ?? 'shanshui.jpg'}`;
}

/** 演示用分享文案（withImages 的分享会带一张封面图，方便看多图布局） */
const shareSeeds: Array<{ spotName: string; content: string; likeCount: number; withImages?: boolean }> = [
  { spotName: '故宫博物院', content: '早上八点半进宫，人少光线好，先去太和殿再从东六宫慢慢逛，一天根本看不完。', likeCount: 32, withImages: true },
  { spotName: '故宫博物院', content: '珍宝馆里那件金瓯永固杯真的值得单独排队，细节多到挪不开眼。', likeCount: 18 },
  { spotName: '西湖', content: '六点半的苏堤只有本地人在跑步，湖面雾还没散，这才是西湖该有的样子。', likeCount: 46, withImages: true },
  { spotName: '西湖', content: '骑车环湖一圈两个半小时，推荐逆时针，后半段正好赶上日落。', likeCount: 27 },
  { spotName: '鼓浪屿', content: '岛上没有车，拖着行李箱走石板路会有点累，建议住一晚，清晨的岛完全是另一个样子。', likeCount: 23, withImages: true },
  { spotName: '成都大熊猫繁育研究基地', content: '九点后熊猫基本都回去睡了，八点到直接冲幼年熊猫别墅，能看到打架。', likeCount: 39 },
  { spotName: '秦始皇兵马俑博物馆', content: '一定请讲解！不然就是看一堆陶人，听完才知道每个坑的排列都有讲究。', likeCount: 21 },
  { spotName: '张家界国家森林公园', content: '两天：第一天袁家界+天子山，第二天金鞭溪徒步，别信"一天玩完"的攻略。', likeCount: 30 },
  { spotName: '洪崖洞', content: '拍全景别在洪崖洞里面，去千厮门大桥上，晚上八点灯全开。', likeCount: 35 },
  { spotName: '布达拉宫', content: '门票要提前预约，进去不能拍照，爬到顶会喘，慢慢走。', likeCount: 25 },
  { spotName: '鸣沙山月牙泉', content: '骑骆驼看日落值得，但记得带鞋套，沙子会灌进鞋里。', likeCount: 19 },
];

async function main() {
  console.log('清空旧数据...');
  await prisma.shareLike.deleteMany();
  await prisma.share.deleteMany();
  await prisma.scenicSpot.deleteMany();
  await prisma.city.deleteMany();
  await prisma.user.deleteMany();

  console.log('写入城市与景点...');
  const spotIdByName = new Map<string, number>();
  const coverByName = new Map<string, string>();
  let cityCount = 0;
  let spotCount = 0;

  for (const city of cities) {
    const created = await prisma.city.create({
      data: {
        name: city.name,
        province: city.province,
        code: city.code,
        pinyin: city.pinyin,
        lat: city.lat,
        lng: city.lng,
        heat: city.heat,
        isHot: city.isHot,
      },
    });
    cityCount++;

    for (const [index, spot] of city.spots.entries()) {
      // 热度按城市热度 + 景点顺序递减，保证列表有层次
      const heat = Math.max(10, city.heat - index * 8 + Math.floor(Math.random() * 6));
      const record = await prisma.scenicSpot.create({
        data: {
          name: spot.name,
          cityId: created.id,
          address: spot.address,
          lat: spot.lat,
          lng: spot.lng,
          level: spot.level ?? null,
          category: spot.category,
          cover: coverOf(spot.category),
          images: JSON.stringify([coverOf(spot.category)]),
          tags: JSON.stringify(spot.tags),
          intro: spot.intro,
          ticket: spot.ticket ?? null,
          openTime: spot.openTime ?? null,
          heat,
          viewCount: heat * 40,
        },
      });
      spotIdByName.set(spot.name, record.id);
      coverByName.set(spot.name, record.cover);
      spotCount++;
    }
  }

  console.log(`城市 ${cityCount} 个，景点 ${spotCount} 个`);

  console.log('写入演示用户与驴友分享...');
  const users = await Promise.all(
    ['山野来信', '阿May的行李箱', '不务正业的摄影师'].map((nickname, i) =>
      prisma.user.create({
        data: {
          openid: `seed_user_${i + 1}`,
          nickname,
          avatar: '',
        },
      }),
    ),
  );

  for (const [i, seed] of shareSeeds.entries()) {
    const spotId = spotIdByName.get(seed.spotName);
    if (!spotId) continue; // 数据里没有的景点直接跳过
    const user = users[i % users.length];
    const createdAt = new Date(Date.now() - i * 6 * 3600 * 1000);

    const share = await prisma.share.create({
      data: {
        spotId,
        userId: user.id,
        content: seed.content,
        images: JSON.stringify(seed.withImages && coverByName.get(seed.spotName) ? [coverByName.get(seed.spotName)] : []),
        likeCount: seed.likeCount,
        heat: Math.round(seed.likeCount * 3 + Math.max(0, 40 - i * 2)),
        createdAt,
      },
    });

    // 给每个分享造一批点赞，保证"是否已点赞"逻辑有真实数据可查
    const likeUsers = users.filter((u) => u.id !== user.id);
    if (likeUsers.length) {
      await prisma.shareLike.createMany({
        data: likeUsers.map((u) => ({ shareId: share.id, userId: u.id })),
      });
    }

    await prisma.scenicSpot.update({
      where: { id: spotId },
      data: { shareCount: { increment: 1 } },
    });
  }

  console.log('种子数据写入完成 ✅');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

