import React, { useEffect, useMemo, useState } from "react";
import {
  UserOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
} from "@ant-design/icons";
import { Avatar, Layout, Menu, Spin, Dropdown, Modal, Badge, Button, Tooltip } from "antd";
import type { MenuProps } from "antd";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { Footer } from "antd/es/layout/layout";
import { getNavItems } from "../../common/siderLinks";
import { useSignoutMutation } from "../../redux/slices/authSlice";
import { clearUser } from "../../redux/slices/userSlice";
import { dashboardApi } from "../../redux/slices/dashboardSlice";
import { getRoleLabel, normalizeRole } from "../../utils/roles";

const { Header, Content, Sider } = Layout;
type NavMenuItem = {
  key?: React.Key;
  children?: NavMenuItem[];
};

interface UserState {
  currentUser: {
    id: string;
    username: string;
    email: string;
    role: string;
  } | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
}

// 💰 Palette revue (look banque premium & sobre)
const FINANCIAL_COLORS = {
  primary: "#0f172a",      // Navy charcoal
  secondary: "#1e293b",    // Slate profond
  accent: "#10b981",       // Vert confiance (finance)
  white: "#ffffff",
  hover: "#f5f7fb",
  border: "#d9e2ec",
};

const findMenuMatch = (
  items: NavMenuItem[],
  pathname: string,
  parents: string[] = []
): { selectedKey: string; openKeys: string[] } | null => {
  let bestMatch: { selectedKey: string; openKeys: string[]; length: number } | null = null;

  for (const item of items) {
    const itemKey = String(item.key ?? "");
    const nextParents = item.children?.length ? [...parents, itemKey] : parents;

    if (item.children?.length) {
      const childMatch = findMenuMatch(item.children, pathname, nextParents);
      if (childMatch && (!bestMatch || childMatch.selectedKey.length > bestMatch.length)) {
        bestMatch = { ...childMatch, length: childMatch.selectedKey.length };
      }
    }

    const isLeaf = !item.children?.length;
    const isPathMatch =
      isLeaf && (pathname === itemKey || (itemKey !== "/" && pathname.startsWith(`${itemKey}/`)));

    if (isPathMatch && (!bestMatch || itemKey.length > bestMatch.length)) {
      bestMatch = { selectedKey: itemKey, openKeys: parents, length: itemKey.length };
    }
  }

  return bestMatch
    ? { selectedKey: bestMatch.selectedKey, openKeys: bestMatch.openKeys }
    : null;
};

const MainLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const user = useSelector((state: { user: UserState }) => state.user.currentUser);
  const isLoading = useSelector((state: { user: UserState }) => state.user.isLoading);
  const prefetchDashboard = dashboardApi.usePrefetch("getPilotageDashboard");

  const [signout] = useSignoutMutation();
  const dispatch = useDispatch();

  const menuItems = useMemo<NonNullable<MenuProps["items"]>>(
    () => getNavItems(user) as NonNullable<MenuProps["items"]>,
    [user]
  );
  const NAV_ITEMS = useMemo<NavMenuItem[]>(() => menuItems as NavMenuItem[], [menuItems]);
  const menuMatch = useMemo(
    () => findMenuMatch(NAV_ITEMS, location.pathname),
    [NAV_ITEMS, location.pathname]
  );
  const isProfileRoute = location.pathname.startsWith("/profile/");
  const selectedMenuKeys = menuMatch ? [menuMatch.selectedKey] : [];
  const derivedOpenKeys = useMemo(() => menuMatch?.openKeys ?? [], [menuMatch]);
  const [openKeys, setOpenKeys] = useState<string[]>(derivedOpenKeys);

  useEffect(() => {
    if (!collapsed && derivedOpenKeys.length > 0) {
      setOpenKeys(derivedOpenKeys);
    }
  }, [collapsed, derivedOpenKeys]);

  useEffect(() => {
    if (normalizeRole(user?.role) === "admin") {
      prefetchDashboard(undefined, { force: false });
    }
  }, [prefetchDashboard, user?.role]);

  const handleSignout = async () => {
    try {
      await signout(null);
      dispatch(clearUser());
      navigate("/login");
    } catch (error) {
      console.error("Erreur de déconnexion :", error);
    }
  };

  const confirmSignout = () => {
    Modal.confirm({
      title: "Confirmation de déconnexion",
      content: "Êtes-vous sûr de vouloir vous déconnecter ?",
      okText: "Oui",
      cancelText: "Non",
      okButtonProps: { danger: true },
      onOk: handleSignout,
    });
  };

  const handleMenuClick = ({ key }: { key: string }) => {
    if (key === "logout") {
      confirmSignout();
    } else if (key === "profile" && user) {
      navigate(`/profile/${user.id}`);
    } else if (key.startsWith("/")) {
      navigate(key);
    }
  };

  const userMenuItems: MenuProps["items"] = [
    {
      key: "profile",
      icon: <UserOutlined />,
      label: "Profil",
    },
    {
      type: "divider" as const,
    },
    {
      key: "logout",
      icon: <LogoutOutlined />,
      label: "Déconnexion",
      danger: true,
    },
  ];

  const formattedUsername = user?.username
    ? user.username.charAt(0).toUpperCase() + user.username.slice(1)
    : "Guest";

  return (
    <>
      <style>{`
        .financial-sider.ant-layout-sider {
          background: #ffffff !important;
          border-right: 1px solid #e2e8f0;
          overflow: visible !important;
        }

        .financial-sider .ant-layout-sider-children {
          display: flex;
          flex-direction: column;
          height: 100%;
          background: transparent;
        }

        .financial-sider-shell {
          display: flex;
          flex-direction: column;
          height: 100%;
          position: relative;
          padding: 10px 10px 12px;
        }

        .financial-menu.ant-menu {
          flex: 1;
          min-height: 0;
          background: transparent !important;
          border-inline-end: none !important;
          color: #0f172a;
          overflow: auto;
          padding-top: 0;
          padding-inline: 0;
        }

        .financial-menu .ant-menu-item,
        .financial-menu .ant-menu-submenu-title {
          width: 100%;
          min-height: 56px;
          height: auto;
          line-height: 1.2;
          display: flex;
          align-items: center;
          margin: 2px 0;
          padding: 10px 12px !important;
          border-radius: 14px;
          border: 1px solid transparent;
          background: transparent !important;
          color: #0f172a !important;
          transition: all 0.2s ease;
          overflow: visible;
          position: relative;
          white-space: normal;
        }

        .financial-menu > .ant-menu-item,
        .financial-menu > .ant-menu-submenu {
          margin-bottom: 2px;
        }

        .financial-menu .ant-menu-item:hover,
        .financial-menu .ant-menu-submenu-title:hover {
          background: linear-gradient(135deg, #f8fbff 0%, #eef6ff 100%) !important;
          border-color: rgba(59, 130, 246, 0.12);
          box-shadow: 0 8px 18px rgba(15, 23, 42, 0.05);
          color: #0f172a !important;
        }

        .financial-menu .ant-menu-submenu-open > .ant-menu-submenu-title {
          background: linear-gradient(135deg, #f8fbff 0%, #eef6ff 100%) !important;
          border-color: rgba(59, 130, 246, 0.16);
          box-shadow: 0 10px 22px rgba(15, 23, 42, 0.06);
        }

        .financial-menu .ant-menu-submenu-selected > .ant-menu-submenu-title {
          background: linear-gradient(135deg, #effcf6 0%, #f0fdfa 100%) !important;
          border-color: rgba(16, 185, 129, 0.18);
          box-shadow: 0 12px 24px rgba(16, 185, 129, 0.08);
        }

        .financial-menu .ant-menu-submenu-title::before,
        .financial-menu .ant-menu-item::before {
          content: "";
          position: absolute;
          left: 0;
          top: 8px;
          bottom: 8px;
          width: 3px;
          border-radius: 999px;
          background: transparent;
          transition: background 0.2s ease;
        }

        .financial-menu .ant-menu-item:hover::before,
        .financial-menu .ant-menu-submenu-title:hover::before,
        .financial-menu .ant-menu-submenu-open > .ant-menu-submenu-title::before {
          background: rgba(59, 130, 246, 0.35);
        }

        .financial-menu .ant-menu-item-selected {
          background: linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%) !important;
          border-color: rgba(16, 185, 129, 0.28);
          box-shadow: 0 14px 28px rgba(16, 185, 129, 0.12);
          color: #065f46 !important;
        }

        .financial-menu .ant-menu-item-selected:hover {
          color: #065f46 !important;
        }

        .financial-menu .ant-menu-item-selected::before,
        .financial-menu .ant-menu-submenu-selected > .ant-menu-submenu-title::before {
          background: linear-gradient(180deg, #10b981 0%, #0f766e 100%);
        }

        .financial-menu .ant-menu-item-selected .financial-nav-title,
        .financial-menu .ant-menu-item-selected .financial-nav-caption,
        .financial-menu .ant-menu-submenu-selected > .ant-menu-submenu-title .financial-nav-title,
        .financial-menu .ant-menu-submenu-selected > .ant-menu-submenu-title .financial-nav-caption {
          color: #065f46 !important;
        }

        .financial-menu .ant-menu-item-selected .financial-nav-icon,
        .financial-menu .ant-menu-submenu-selected > .ant-menu-submenu-title .financial-nav-icon {
          background: rgba(255, 255, 255, 0.95) !important;
          color: #065f46 !important;
          box-shadow: 0 12px 24px rgba(16, 185, 129, 0.14) !important;
        }

        .financial-menu .ant-menu-item .ant-menu-title-content,
        .financial-menu .ant-menu-submenu-title .ant-menu-title-content {
          display: flex;
          align-items: center;
          flex: 1;
          min-width: 0;
          min-height: 38px;
        }

        .financial-menu .ant-menu-item .ant-menu-item-icon,
        .financial-menu .ant-menu-submenu-title .ant-menu-item-icon {
          min-width: 38px;
          width: 38px;
          height: 38px;
          margin-inline-end: 12px !important;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .financial-menu .ant-menu-submenu-arrow {
          color: #64748b;
          inset-inline-end: 18px;
          margin-top: 0;
          transform: translateY(-50%);
          top: 50%;
        }

        .financial-menu .ant-menu-sub.ant-menu-inline {
          background: transparent !important;
          margin-top: 2px;
          padding-bottom: 0;
        }

        .financial-menu .ant-menu-sub .ant-menu-item {
          margin-top: 2px;
          min-height: 46px;
          padding: 8px 12px 8px 24px !important;
          border-radius: 12px;
        }

        .financial-menu .ant-menu-sub .ant-menu-item .ant-menu-item-icon {
          min-width: 32px;
          width: 32px;
          height: 32px;
          margin-inline-end: 10px !important;
        }

        .financial-menu .ant-menu-sub .financial-nav-icon {
          transform: scale(0.92);
          transform-origin: center;
        }

        .financial-menu .ant-menu-sub .financial-nav-title {
          font-size: 13px;
        }

        .financial-menu .ant-menu-sub .financial-nav-caption {
          font-size: 10px;
        }

        .financial-menu.ant-menu-inline-collapsed .ant-menu-item,
        .financial-menu.ant-menu-inline-collapsed .ant-menu-submenu-title {
          padding: 10px 0 !important;
          justify-content: center;
        }

        .financial-menu.ant-menu-inline-collapsed .ant-menu-item .ant-menu-item-icon,
        .financial-menu.ant-menu-inline-collapsed .ant-menu-submenu-title .ant-menu-item-icon {
          margin-inline-end: 0 !important;
        }

        .financial-menu.ant-menu-inline-collapsed .ant-menu-item .ant-menu-title-content,
        .financial-menu.ant-menu-inline-collapsed .ant-menu-submenu-title .ant-menu-title-content {
          display: none;
        }

        .financial-nav-label {
          display: flex;
          flex-direction: column;
          justify-content: center;
          gap: 2px;
          min-width: 0;
        }

        .financial-nav-title {
          font-size: 14px;
          line-height: 1.15;
          font-weight: 700;
          color: inherit;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .financial-nav-caption {
          font-size: 11px;
          line-height: 1.2;
          color: #64748b;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .financial-menu .ant-menu-item:hover .financial-nav-caption,
        .financial-menu .ant-menu-submenu-title:hover .financial-nav-caption {
          color: #475569;
        }

        .financial-menu .ant-menu-item:hover .financial-nav-title,
        .financial-menu .ant-menu-submenu-title:hover .financial-nav-title,
        .financial-menu .ant-menu-submenu-open > .ant-menu-submenu-title .financial-nav-title {
          color: #0b1324;
        }

        .financial-menu .ant-menu-item:hover .financial-nav-icon,
        .financial-menu .ant-menu-submenu-title:hover .financial-nav-icon,
        .financial-menu .ant-menu-submenu-open > .ant-menu-submenu-title .financial-nav-icon {
          transform: scale(1.02);
        }

        .financial-menu .ant-menu-submenu-selected > .ant-menu-submenu-title .ant-menu-submenu-arrow,
        .financial-menu .ant-menu-submenu-open > .ant-menu-submenu-title .ant-menu-submenu-arrow {
          color: #047857;
        }

        .financial-sider-loader {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .financial-sider-footer {
          margin-top: auto;
          padding-top: 2px;
        }

        .financial-sidebar-toggle.ant-btn {
          position: absolute;
          top: 22px;
          right: -20px;
          z-index: 4;
          width: 40px;
          min-width: 40px;
          height: 68px;
          padding-inline: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 18px;
          border: 1px solid rgba(191, 219, 254, 0.95);
          background: linear-gradient(180deg, #ffffff 0%, #f8fbff 35%, #dbeafe 100%);
          color: #0f172a;
          font-weight: 700;
          box-shadow: 0 16px 34px rgba(15, 23, 42, 0.18);
          transition: transform 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
        }

        .financial-sidebar-toggle.ant-btn::before {
          content: "";
          position: absolute;
          left: 7px;
          top: 18px;
          bottom: 18px;
          width: 4px;
          border-radius: 999px;
          background: linear-gradient(180deg, #93c5fd 0%, #10b981 100%);
          opacity: 0.95;
        }

        .financial-sidebar-toggle.ant-btn .anticon {
          font-size: 18px;
          margin-left: 4px;
        }

        .financial-sidebar-toggle.ant-btn:hover {
          background: linear-gradient(180deg, #ffffff 0%, #eef6ff 40%, #bfdbfe 100%) !important;
          border-color: #bfdbfe !important;
          color: #0b1324 !important;
          box-shadow: 0 18px 38px rgba(15, 23, 42, 0.22);
          transform: translateX(1px) scale(1.04);
        }

        .financial-sidebar-toggle.is-collapsed.ant-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        .financial-user-card {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px;
          border-radius: 18px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          box-shadow: 0 12px 24px rgba(15, 23, 42, 0.04);
          color: #0f172a;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .financial-user-card:hover {
          background: #f1f5f9;
          transform: translateY(-1px);
        }

        .financial-user-card.is-active {
          background: linear-gradient(135deg, #effcf6 0%, #f0fdfa 100%);
          border-color: rgba(16, 185, 129, 0.22);
          box-shadow: 0 12px 26px rgba(16, 185, 129, 0.08);
        }

        .financial-user-card.is-collapsed {
          justify-content: center;
          padding: 10px;
        }

        .financial-user-name {
          font-size: 13px;
          font-weight: 700;
          color: #0f172a;
        }

        .financial-user-role {
          margin-top: 2px;
          font-size: 11px;
          color: #475569;
        }

        .financial-user-email {
          margin-top: 2px;
          font-size: 11px;
          color: #64748b;
        }

        .financial-logout.ant-btn {
          width: 100%;
          margin-top: 10px;
          height: 40px;
          border-radius: 14px;
          border: 1px solid #fecaca;
          background: #fff1f2;
          color: #be123c;
          font-weight: 600;
        }

        .financial-logout.ant-btn:hover {
          background: #ffe4e6 !important;
          border-color: #fda4af !important;
          color: #9f1239 !important;
        }

        .financial-logout.is-collapsed.ant-btn {
          padding-inline: 0;
          display: inline-flex;
          justify-content: center;
        }

        @media (max-width: 992px) {
          .financial-sider-shell {
            padding: 8px 8px 10px;
          }

          .financial-menu .ant-menu-item,
          .financial-menu .ant-menu-submenu-title {
            min-height: 52px;
            padding: 9px 11px !important;
          }

          .financial-menu .ant-menu-item .ant-menu-item-icon,
          .financial-menu .ant-menu-submenu-title .ant-menu-item-icon {
            min-width: 36px;
            width: 36px;
            height: 36px;
            margin-inline-end: 10px !important;
          }

          .financial-nav-title {
            font-size: 13px;
          }

          .financial-nav-caption {
            font-size: 10px;
          }

          .financial-menu .ant-menu-sub .ant-menu-item {
            min-height: 44px;
            padding: 7px 11px 7px 22px !important;
          }

          .financial-menu .ant-menu-sub .ant-menu-item .ant-menu-item-icon {
            min-width: 30px;
            width: 30px;
            height: 30px;
            margin-inline-end: 8px !important;
          }

          .financial-sidebar-toggle.ant-btn {
            top: 20px;
            right: -16px;
            width: 36px;
            min-width: 36px;
            height: 60px;
          }

          .financial-sidebar-toggle.ant-btn .anticon {
            font-size: 16px;
          }
        }
      `}</style>
      <Layout style={{ minHeight: "100vh", overflow: "hidden", background: "#edf2f7" }}>
      {/* En-tête Premium */}
      <Header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: `linear-gradient(90deg, ${FINANCIAL_COLORS.primary} 0%, ${FINANCIAL_COLORS.secondary} 70%)`,
          padding: "0 24px",
          boxShadow: "0 14px 34px rgba(15, 23, 42, 0.28)",
          height: "70px",
          position: "sticky",
          top: 0,
          zIndex: 100,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <img
            src="/logo-miner.png"
            alt="Logo EL-RAED"
            style={{
              width: "38px",
              height: "38px",
              objectFit: "cover",
              borderRadius: "50%",
              boxShadow: "0 6px 16px rgba(15, 23, 42, 0.28)",
              border: "2px solid rgba(255, 255, 255, 0.18)",
              background: "#ffffff",
            }}
          />
          <span style={{ color: FINANCIAL_COLORS.white, fontSize: "18px", fontWeight: 700, letterSpacing: "0.5px" }}>
            EL-RAED Gestion Financière
          </span>
        </div>

        <Dropdown
          menu={{ items: userMenuItems, onClick: handleMenuClick }}
          trigger={["click"]}
        >
          <div
            className="flex items-center gap-3 text-white cursor-pointer hover:opacity-80 transition-opacity"
            style={{ padding: "8px 12px", borderRadius: "8px" }}
          >
            <Avatar size={40} icon={<UserOutlined />} style={{ backgroundColor: FINANCIAL_COLORS.accent }} />
            <div style={{ lineHeight: "1.2" }}>
              <div style={{ fontSize: "13px", fontWeight: 600 }}>{formattedUsername}</div>
              <div style={{ fontSize: "11px", opacity: 0.8, marginTop: "2px" }}>
                {user?.role && getRoleLabel(user.role)}
              </div>
            </div>
          </div>
        </Dropdown>
      </Header>

      <Layout>
        {/* Sidebar Amélioré */}
        <Sider
          collapsible
          collapsed={collapsed}
          onCollapse={setCollapsed}
          width={280}
          collapsedWidth={92}
          className="financial-sider"
          style={{
            background: "#ffffff",
            boxShadow: "10px 0 34px rgba(15, 23, 42, 0.06)",
            transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
            position: "sticky",
            top: 70,
            height: "calc(100vh - 70px)",
            overflow: "visible",
          }}
          breakpoint="md"
          trigger={null}
        >
          <div className="financial-sider-shell">
            <Tooltip title={collapsed ? "Afficher le menu" : "Réduire le menu"}>
              <Button
                type="text"
                icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
                className={`financial-sidebar-toggle ${collapsed ? "is-collapsed" : ""}`}
                onClick={() => setCollapsed((prev) => !prev)}
              />
            </Tooltip>

            {isLoading ? (
              <div className="financial-sider-loader">
                <Spin />
              </div>
            ) : (
              <Menu
                mode="inline"
                triggerSubMenuAction="click"
                inlineIndent={14}
                inlineCollapsed={collapsed}
                selectedKeys={selectedMenuKeys}
                openKeys={collapsed ? [] : openKeys}
                onOpenChange={(keys) => setOpenKeys(keys as string[])}
                onClick={handleMenuClick}
                className="financial-menu"
                items={menuItems}
              />
            )}

            <div className="financial-sider-footer">
              <div
                className={`financial-user-card ${collapsed ? "is-collapsed" : ""} ${isProfileRoute ? "is-active" : ""}`}
                onClick={() => user && navigate(`/profile/${user.id}`)}
              >
                <Badge dot color={FINANCIAL_COLORS.accent} offset={[-3, 3]}>
                  <Avatar
                    size={collapsed ? 34 : 40}
                    icon={<UserOutlined />}
                    style={{ backgroundColor: "#0f766e" }}
                  />
                </Badge>
                {!collapsed ? (
                  <div style={{ minWidth: 0 }}>
                    <div className="financial-user-name">{formattedUsername}</div>
                    <div className="financial-user-role">{user?.role && getRoleLabel(user.role)}</div>
                    <div className="financial-user-email">{user?.email}</div>
                  </div>
                ) : null}
              </div>

              <Tooltip title={collapsed ? "Déconnexion" : ""}>
                <Button
                  type="text"
                  icon={<LogoutOutlined />}
                  className={`financial-logout ${collapsed ? "is-collapsed" : ""}`}
                  onClick={confirmSignout}
                >
                  {!collapsed ? "Déconnexion" : null}
                </Button>
              </Tooltip>
            </div>
          </div>
        </Sider>

        {/* Contenu Principal */}
        <Layout>
          <Content
            style={{
              padding: "24px",
              margin: 0,
              minHeight: "calc(100vh - 70px)",
              maxHeight: "calc(100vh - 70px)",
              background: "linear-gradient(180deg, #eef4f8 0%, #f8fafc 55%, #eefaf4 100%)",
              overflow: "auto",
            }}
          >
            <Outlet />
          </Content>
        </Layout>
      </Layout>

      {/* Footer */}
      <Footer
        style={{
          textAlign: "center",
          background: `linear-gradient(90deg, ${FINANCIAL_COLORS.primary} 0%, ${FINANCIAL_COLORS.secondary} 100%)`,
          color: FINANCIAL_COLORS.white,
          padding: "20px 24px",
          fontSize: "13px",
        }}
      >
        <div style={{ opacity: 0.9 }}>
          EL-RAED Gestion Financière ©{new Date().getFullYear()} | Gestion intégrée de la trésorerie, des paiements et du pilotage financier
        </div>
      </Footer>
    </Layout>
    </>
  );
};

export default MainLayout;
