"""Build the local index from a read-only 萌典 index and the three 國教院 XLSX files."""

import argparse
import json
import re
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile

NS = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
LEVEL = re.compile(r"第([1-7])\*?級")
HAN = re.compile(r"[\u3400-\u4dbf\u4e00-\u9fff]{2,4}")
SCHOOL_AND_DAILY_LIFE = """
小學生 國小 國民小學 一年級 二年級 三年級 四年級 五年級 六年級
橡皮擦 削鉛筆機 鉛筆盒 原子筆 蠟筆 彩色筆 畫圖 著色 圖畫紙 剪刀 膠水 尺子
注音符號 聯絡簿 作業簿 練習簿 課本 課文 作業 功課 生字 筆順 部首 造句 查字典
國語 數學 自然科 美勞 體育課 音樂課 上課 下課 放學 早自習 班長 同班 同桌
教室 操場 跑道 籃球場 圖書館 活動中心 運動會 接力賽 跳繩 躲避球 溜滑梯
遊樂場 盪鞦韆 遊戲場 跑步 拔河 捉迷藏 猜拳 拼圖 積木 扮家家酒 玩具
校車 斑馬線 紅綠燈 人行道 安全帽 腳踏車 公車 捷運 渡輪
牙刷 牙膏 漱口杯 手帕 水壺 保溫瓶 便當盒 雨衣 雨鞋 拖鞋 運動鞋
豆漿 饅頭 飯糰 蛋餅 地瓜 吐司 麵包 水果 芭樂 蓮霧 荔枝 鳳梨 木瓜 芒果
蝴蝶 蚯蚓 恐龍 獨角仙 蜻蜓 蟋蟀 蚱蜢 蝌蚪 青蛙 蝸牛 螢火蟲 七星瓢蟲
松鼠 兔子 企鵝 斑馬 長頸鹿 大象 老虎 石虎 海豚 海龜 樹蛙
向日葵 蒲公英 榕樹 木棉 花瓣 種子 發芽 落葉 稻田 菜園 池塘
彩虹 白雲 星星 月亮 太陽 閃電 打雷 颱風 毛毛雨 流星 地震
消防車 救護車 垃圾車 資源回收 餐盒 洗手 刷牙 漱口 大掃除
元宵節 兒童節 母親節 父親節 端午節 中秋節 教師節
"""
# 詞頻不是適齡分級；排除明顯不適合隨機呈現的成人用詞。
ADULT_TERMS = set("""
性交 性交媾 性行為 性愛 性器官 性高潮 性幻想 性虐待 性交易 性工作者 性產業
性愛場面 色情片 色情 色情網站 春宮 嫖妓 賣淫 妓女 妓院 淫亂 淫蕩 荒淫 強姦
姦淫 強暴 姦殺 調情 賣春 自慰 手淫 射精 陰莖 陰道 陰蒂 陰囊 勃起
陽痿 遺精 夢遺 早洩 奸淫 援交 包二奶 幹你娘 三小 王八蛋 他媽的
""".split())


def rows(path):
    with ZipFile(path) as xlsx:
        strings = []
        if "xl/sharedStrings.xml" in xlsx.namelist():
            strings = [
                "".join(text.text or "" for text in item.findall(".//s:t", NS))
                for item in ET.fromstring(xlsx.read("xl/sharedStrings.xml"))
            ]
        # All three source tables store the main data on the first sheet.
        with xlsx.open("xl/worksheets/sheet1.xml") as sheet:
            for _, row in ET.iterparse(sheet, events=("end",)):
                if row.tag != f"{{{NS['s']}}}row":
                    continue
                cells = {}
                for cell in row.findall("s:c", NS):
                    column = cell.attrib["r"].rstrip("0123456789")
                    value = cell.findtext("s:v", namespaces=NS)
                    if cell.get("t") == "s" and value is not None:
                        value = strings[int(value)]
                    elif cell.get("t") == "inlineStr":
                        value = "".join(t.text or "" for t in cell.findall(".//s:t", NS))
                    if value is not None:
                        cells[column] = value
                row.clear()
                if cells.get("A", "").isdigit():
                    yield cells


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("moedict", "characters", "terms", "frequency", "output"):
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    index = set(json.loads(args.moedict.read_text(encoding="utf-8")))

    character_rank = {}
    for row in rows(args.characters):
        title = row["B"]
        level = LEVEL.search(row["D"])
        if level and len(title) == 1 and title in index:
            frequency = float(row.get("E") or 0) + float(row.get("F") or 0)
            character_rank[title] = (int(level[1]), -frequency, title)
    characters = set(sorted(character_rank, key=character_rank.__getitem__)[:2000])

    term_level = {}
    for row in rows(args.terms):
        if level := LEVEL.search(row["C"]):
            for variant in row["B"].split("／"):
                title = re.sub(r"[0-9]+$", "", variant.strip())
                if title in index and HAN.fullmatch(title):
                    term_level[title] = min(int(level[1]), term_level.get(title, 8))
    eligible_terms = {title for title in term_level if set(title) <= characters}
    frequency = {
        row["B"]: float(row["L"]) for row in rows(args.frequency) if row.get("B") in eligible_terms
    }

    def term_rank(title):
        level = term_level[title]
        return (level > 4, -frequency.get(title, 0) / (1 + 0.5 * max(0, level - 5)), level, title)

    picked = index.intersection(SCHOOL_AND_DAILY_LIFE.split())
    picked.update(
        sorted(eligible_terms - picked - ADULT_TERMS, key=term_rank)[: 5000 - len(picked)]
    )
    if len(characters) != 2000 or len(picked) != 5000 or not all(map(HAN.fullmatch, picked)):
        parser.error("expected 2,000 characters and 5,000 two- to four-character terms")
    entries: list[tuple[str, int | None]] = [
        (title, character_rank[title][0]) for title in sorted(characters)
    ]
    entries.extend((title, term_level.get(title)) for title in sorted(picked))
    for grade in (None, *range(1, 7)):
        output = args.output if grade is None else args.output.with_name(
            f"{args.output.stem}-{grade}{args.output.suffix}"
        )
        titles = [
            f"{title}_{level if level is not None else ''}"
            for title, level in entries
            if grade is None or (level is not None and level <= grade)
        ]
        output.write_text(json.dumps(titles, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
