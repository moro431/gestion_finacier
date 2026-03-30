import {
  PieChartOutlined,
  WalletOutlined,
  BankOutlined,
  CreditCardOutlined,
  SafetyCertificateOutlined,
  FundProjectionScreenOutlined,
  ProfileOutlined,
  TeamOutlined,
  ClusterOutlined,
  ApartmentOutlined,
  DollarCircleOutlined,
} from "@ant-design/icons";
import { normalizeRole } from "../utils/roles";

interface UserProps {
  id: string;
  username: string;
  email: string;
  role: string;
}

type NavIconOptions = {
  background: string;
  color: string;
  size?: number;
};

const SUBMENU_ICON_SIZE = 28;

const createNavIcon = (icon: JSX.Element, { background, color, size = 34 }: NavIconOptions) => (
  <span
    className="financial-nav-icon"
    style={{
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: size,
      height: size,
      borderRadius: size <= SUBMENU_ICON_SIZE ? 10 : 12,
      background,
      color,
      boxShadow:
        size <= SUBMENU_ICON_SIZE
          ? "inset 0 1px 0 rgba(255,255,255,0.08), 0 6px 16px rgba(15,23,42,0.14)"
          : "inset 0 1px 0 rgba(255,255,255,0.08), 0 10px 24px rgba(15,23,42,0.18)",
      flexShrink: 0,
    }}
  >
    {icon}
  </span>
);

const createNavLabel = (title: string, caption?: string) => (
  <span className="financial-nav-label">
    <span className="financial-nav-title">{title}</span>
    {caption ? <span className="financial-nav-caption">{caption}</span> : null}
  </span>
);

export const getNavItems = (user: UserProps | null) => {
  if (!user) {
    return [];
  }

  const normalizedRole = normalizeRole(user.role);

  const ADMIN_ITEMS = [
    {
      label: createNavLabel("Tableau de bord", "Vue d'ensemble"),
      key: "/dashboard",
      icon: createNavIcon(<PieChartOutlined />, {
        background: "linear-gradient(135deg, rgba(56,189,248,0.22), rgba(45,212,191,0.2))",
        color: "#67e8f9",
      }),
    },
    {
      label: createNavLabel("Relations", "Acteurs et partenaires"),
      key: "section-relations",
      icon: createNavIcon(<TeamOutlined />, {
        background: "linear-gradient(135deg, rgba(168,85,247,0.22), rgba(236,72,153,0.16))",
        color: "#d8b4fe",
      }),
      children: [
        {
          label: createNavLabel("Investisseurs"),
          key: "/finance/investisseurs",
          icon: createNavIcon(<FundProjectionScreenOutlined />, {
            background: "linear-gradient(135deg, rgba(251,146,60,0.22), rgba(248,113,113,0.18))",
            color: "#fdba74",
            size: SUBMENU_ICON_SIZE,
          }),
        },
        {
          label: createNavLabel("Employés"),
          key: "/finance/demandeurs",
          icon: createNavIcon(<TeamOutlined />, {
            background: "linear-gradient(135deg, rgba(148,163,184,0.2), rgba(100,116,139,0.16))",
            color: "#cbd5e1",
            size: SUBMENU_ICON_SIZE,
          }),
        },
      ],
    },
    {
      label: createNavLabel("Trésorerie", "Banques, comptes, caisse"),
      key: "section-tresorerie",
      icon: createNavIcon(<ApartmentOutlined />, {
        background: "linear-gradient(135deg, rgba(16,185,129,0.22), rgba(34,197,94,0.18))",
        color: "#6ee7b7",
      }),
      children: [
        {
          label: createNavLabel("Banques"),
          key: "/finance/banques",
          icon: createNavIcon(<BankOutlined />, {
            background: "linear-gradient(135deg, rgba(59,130,246,0.24), rgba(96,165,250,0.18))",
            color: "#93c5fd",
            size: SUBMENU_ICON_SIZE,
          }),
        },
        {
          label: createNavLabel("Comptes"),
          key: "/finance/comptes",
          icon: createNavIcon(<CreditCardOutlined />, {
            background: "linear-gradient(135deg, rgba(45,212,191,0.22), rgba(14,165,233,0.18))",
            color: "#99f6e4",
            size: SUBMENU_ICON_SIZE,
          }),
        },
        {
          label: createNavLabel("Chèques"),
          key: "/finance/cheques",
          icon: createNavIcon(<SafetyCertificateOutlined />, {
            background: "linear-gradient(135deg, rgba(244,114,182,0.24), rgba(192,132,252,0.18))",
            color: "#f9a8d4",
            size: SUBMENU_ICON_SIZE,
          }),
        },
        {
          label: createNavLabel("Caisses"),
          key: "/finance/caisses",
          icon: createNavIcon(<WalletOutlined />, {
            background: "linear-gradient(135deg, rgba(234,179,8,0.24), rgba(251,191,36,0.18))",
            color: "#fde68a",
            size: SUBMENU_ICON_SIZE,
          }),
        },
      ],
    },
    {
      label: createNavLabel("Opérations", "Besoins, salaires, production"),
      key: "section-operations",
      icon: createNavIcon(<ClusterOutlined />, {
        background: "linear-gradient(135deg, rgba(16,185,129,0.2), rgba(14,165,233,0.16))",
        color: "#86efac",
      }),
      children: [
        {
          label: createNavLabel("Besoins"),
          key: "/finance/besoins",
          icon: createNavIcon(<ProfileOutlined />, {
            background: "linear-gradient(135deg, rgba(244,114,182,0.2), rgba(251,146,60,0.16))",
            color: "#fbcfe8",
            size: SUBMENU_ICON_SIZE,
          }),
        },
        {
          label: createNavLabel("Salaires"),
          key: "/finance/salaires",
          icon: createNavIcon(<DollarCircleOutlined />, {
            background: "linear-gradient(135deg, rgba(52,211,153,0.22), rgba(16,185,129,0.16))",
            color: "#a7f3d0",
            size: SUBMENU_ICON_SIZE,
          }),
        },
        {
          label: createNavLabel("Production"),
          key: "/operations/production",
          icon: createNavIcon(<ClusterOutlined />, {
            background: "linear-gradient(135deg, rgba(59,130,246,0.24), rgba(45,212,191,0.18))",
            color: "#bfdbfe",
            size: SUBMENU_ICON_SIZE,
          }),
        },
      ],
    },
  ];

  switch (normalizedRole) {
    case "admin":
      return ADMIN_ITEMS;
    default:
      return [];
  }
};
