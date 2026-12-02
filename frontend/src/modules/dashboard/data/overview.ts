export interface OverviewApp {
  id: string;
  icon: 'hmg' | 'ecoc' | 'bdd';
  url?: string;
  group: "mine" | "more";
  initialStatus: "active" | "inactive";
  new?: boolean;
}

export const overviewApps: OverviewApp[] = [
  // 2026-12-02 用户裁决：HMG 启动不再打开本地工作台，路由后续提供，暂走占位提示。
  { id: "hmg", icon: "hmg", group: "mine", initialStatus: "active" },
  // 「更多应用」分组：地址尚未接入，默认待激活；激活后启动会提示地址未接入。
  { id: "ecoc", icon: "ecoc", group: "more", initialStatus: "inactive" },
  { id: "bdd", icon: "bdd", group: "more", initialStatus: "inactive" },
];
