import { Layout, Menu, Dropdown, Space } from "antd";
import {
  UserOutlined,
  LogoutOutlined,
  DownOutlined,
} from "@ant-design/icons";
import { Link, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { selectCurrentUser, clearUser } from "../../redux/slices/userSlice";
import { useSignoutMutation } from "../../redux/slices/authSlice";

const { Header } = Layout;

const Navbar = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [signout] = useSignoutMutation();
  const user = useSelector(selectCurrentUser);
  const users = user;

  const handleSignout = async () => {
    try {
      await signout(null);
      dispatch(clearUser());
      navigate("/login");
    } catch (error) {
      console.error("Erreur de déconnexion :", error);
    }
  };

  const userMenu = (
    <Menu>
      <Menu.Item key="1" icon={<UserOutlined />}>
        <Link to={`/profilETD/${users?.id}`}>Profil</Link>
      </Menu.Item>
      <Menu.Item key="2" icon={<LogoutOutlined />} onClick={handleSignout}>
        Déconnexion
      </Menu.Item>
    </Menu>
  );

  return (
    <Header
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        background: "#fff",
        padding: "0 24px",
        position: "sticky",
        top: 0,
        zIndex: 120,
        boxShadow: "0 6px 14px rgba(0,0,0,0.06)",
        backdropFilter: "blur(3px)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center" }}>
        <Link to="#">
          <img
            src="/isi.png"
            alt="Logo"
            className="w-32 h-10 object-contain"
            style={{ marginRight: 16 }}
          />
        </Link>
      </div>

      <div style={{ flex: 1, display: "flex", justifyContent: "center" }}>
        <Menu
          mode="horizontal"
          style={{
            borderBottom: "none",
            background: "transparent",
            fontWeight: "bold",
          }}
          defaultSelectedKeys={["2"]}
        >
          <Menu.Item key="1">Dashboard</Menu.Item>
          <Menu.Item key="2">Documents</Menu.Item>
          <Menu.Item key="3">Recherche</Menu.Item>
        </Menu>
      </div>

      <div>
        <Dropdown overlay={userMenu} trigger={["click"]}>
          <a onClick={(e) => e.preventDefault()} style={{ color: "#333" }}>
            <Space>
              {users?.username || "Utilisateur"}
              <DownOutlined />
            </Space>
          </a>
        </Dropdown>
      </div>
    </Header>
  );
};

export default Navbar;
