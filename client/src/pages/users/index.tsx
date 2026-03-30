import { useMemo, useState } from "react";
import {
  Button,
  Form,
  Input,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  message,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  PlusOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import {
  useCreateUserMutation,
  useDeleteUserMutation,
  useGetAllUsersQuery,
  useUpdateUserMutation,
} from "../../redux/slices/usersSlice";

const { Title, Text } = Typography;

interface UserRecord {
  id: string;
  username: string;
  email: string;
  role: string;
  createdAt?: string;
}

interface UserFormValues {
  username: string;
  email: string;
  role: string;
  password?: string;
}

const roleColor: Record<string, string> = {
  admin: "green",
  employee: "geekblue",
};

const formatDate = (value?: string) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("fr-FR");
};

const Users = () => {
  const { data, isLoading, isError, refetch } = useGetAllUsersQuery(undefined);
  const [createUser, { isLoading: creating }] = useCreateUserMutation();
  const [updateUser, { isLoading: updating }] = useUpdateUserMutation();
  const [deleteUser, { isLoading: deleting }] = useDeleteUserMutation();

  const [form] = Form.useForm<UserFormValues>();
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserRecord | null>(null);
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null);

  const users = (data as UserRecord[] | undefined) ?? [];

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return users;

    return users.filter((user) => {
      return (
        user.username.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term) ||
        user.role.toLowerCase().includes(term)
      );
    });
  }, [search, users]);

  const openCreateModal = () => {
    setEditingUser(null);
    form.resetFields();
    form.setFieldsValue({ role: "admin" });
    setModalOpen(true);
  };

  const openEditModal = (user: UserRecord) => {
    setEditingUser(user);
    form.setFieldsValue({
      username: user.username,
      email: user.email,
      role: "admin",
      password: "",
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingUser(null);
    form.resetFields();
  };

  const handleSubmit = async (values: UserFormValues) => {
    const payload = {
      username: values.username.trim(),
      email: values.email.trim(),
      role: "admin",
      ...(values.password ? { password: values.password } : {}),
    };

    try {
      if (editingUser) {
        await updateUser({ id: editingUser.id, ...payload }).unwrap();
        message.success("Utilisateur mis à jour");
      } else {
        if (!values.password) {
          message.error("Le mot de passe est obligatoire");
          return;
        }

        await createUser(payload).unwrap();
        message.success("Utilisateur créé");
      }

      closeModal();
      refetch();
    } catch (error: any) {
      const errMsg =
        error?.data?.message ||
        error?.data?.errors?.[0]?.msg ||
        "Opération impossible";
      message.error(errMsg);
    }
  };

  const handleDelete = async (userId: string) => {
    try {
      await deleteUser(userId).unwrap();
      if (selectedUser?.id === userId) {
        setSelectedUser(null);
      }
      message.success("Utilisateur supprimé");
      refetch();
    } catch (error: any) {
      const errMsg = error?.data?.message || "Suppression impossible";
      message.error(errMsg);
    }
  };

  const columns: ColumnsType<UserRecord> = [
    {
      title: "Utilisateur",
      key: "user",
      render: (_value, record) => (
        <div className="min-w-0">
          <Text strong className="!block !text-slate-900">
            {record.username}
          </Text>
          <Text type="secondary" className="!block truncate">
            {record.email}
          </Text>
        </div>
      ),
    },
    {
      title: "Rôle",
      dataIndex: "role",
      key: "role",
      width: 140,
      render: (value: string) => (
        <Tag color={roleColor[value] || "default"}>{value.toUpperCase()}</Tag>
      ),
    },
    {
      title: "Créé le",
      dataIndex: "createdAt",
      key: "createdAt",
      width: 220,
      render: (value: string) => formatDate(value),
    },
    {
      title: "Actions",
      key: "actions",
      width: 180,
      render: (_value, record) => (
        <Space>
          <Button size="small" icon={<EyeOutlined />} onClick={() => setSelectedUser(record)}>
            Voir
          </Button>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEditModal(record)}>
            Modifier
          </Button>
          <Popconfirm
            title="Supprimer cet utilisateur ?"
            okText="Oui"
            cancelText="Non"
            onConfirm={() => handleDelete(record.id)}
          >
            <Button size="small" danger icon={<DeleteOutlined />} loading={deleting} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  if (isLoading) {
    return <div>Chargement...</div>;
  }

  if (isError) {
    return <div>Erreur lors de la récupération des utilisateurs.</div>;
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 rounded-[28px] border border-slate-200 bg-white p-6 shadow-[0_18px_48px_rgba(15,23,42,0.08)] lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Title level={3} style={{ margin: 0 }}>
            Utilisateurs
          </Title>
          <p className="mt-2 text-sm text-slate-500">
            Gestion centrée sur les administrateurs de la plateforme financière.
          </p>
        </div>

        <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal}>
          Nouvel admin
        </Button>
      </div>

      <div className="rounded-[28px] border border-slate-200 bg-white p-4 shadow-[0_18px_48px_rgba(15,23,42,0.08)]">
        <div className="mb-4 flex flex-col gap-3 border-b border-slate-200 pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-base font-semibold text-slate-900">Liste des administrateurs</p>
            <p className="mt-1 text-xs font-medium text-slate-500">
              Recherche et pagination rattachées directement à la liste.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Input
              prefix={<SearchOutlined />}
              placeholder="Rechercher un utilisateur"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              allowClear
              className="w-full sm:w-[320px]"
            />
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              {filteredUsers.length} résultat{filteredUsers.length > 1 ? "s" : ""}
            </span>
          </div>
        </div>

        <Table
          rowKey="id"
          dataSource={filteredUsers}
          columns={columns}
          pagination={{ pageSize: 8 }}
        />
      </div>

      <Modal
        open={modalOpen}
        title={editingUser ? "Modifier l'utilisateur" : "Créer un administrateur"}
        onCancel={closeModal}
        footer={null}
        destroyOnClose
      >
        <Form
          layout="vertical"
          form={form}
          onFinish={handleSubmit}
          initialValues={{ role: "admin" }}
        >
          <Form.Item
            label="Nom d'utilisateur"
            name="username"
            rules={[{ required: true, message: "Nom d'utilisateur obligatoire" }]}
          >
            <Input placeholder="Nom d'utilisateur" autoComplete="username" />
          </Form.Item>

          <Form.Item
            label="Email"
            name="email"
            rules={[
              { required: true, message: "Email obligatoire" },
              { type: "email", message: "Email invalide" },
            ]}
          >
            <Input
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="Email"
            />
          </Form.Item>

          <Form.Item label="Rôle" name="role">
            <Select
              disabled
              options={[{ value: "admin", label: "Administrateur" }]}
            />
          </Form.Item>

          <Form.Item
            label={editingUser ? "Nouveau mot de passe (optionnel)" : "Mot de passe"}
            name="password"
            rules={
              editingUser
                ? [{ min: 6, message: "Minimum 6 caractères" }]
                : [
                    { required: true, message: "Mot de passe obligatoire" },
                    { min: 6, message: "Minimum 6 caractères" },
                  ]
            }
          >
            <Input.Password autoComplete="new-password" placeholder="Mot de passe" />
          </Form.Item>

          <div className="rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            Les comptes créés ou modifiés ici sont ramenés sur le périmètre <strong>admin</strong>.
          </div>

          <Form.Item className="!mb-0 !mt-5">
            <Space style={{ width: "100%", justifyContent: "flex-end" }}>
              <Button onClick={closeModal}>Annuler</Button>
              <Button type="primary" htmlType="submit" loading={creating || updating}>
                {editingUser ? "Mettre à jour" : "Créer"}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={Boolean(selectedUser)}
        title="Détails utilisateur"
        onCancel={() => setSelectedUser(null)}
        footer={null}
      >
        {selectedUser ? (
          <div className="space-y-4">
            <div>
              <Text type="secondary">Nom d'utilisateur</Text>
              <div className="text-base font-semibold text-slate-900">{selectedUser.username}</div>
            </div>
            <div>
              <Text type="secondary">Email</Text>
              <div className="text-base font-semibold text-slate-900">{selectedUser.email}</div>
            </div>
            <div>
              <Text type="secondary">Rôle actuel</Text>
              <div className="mt-1">
                <Tag color={roleColor[selectedUser.role] || "default"}>
                  {selectedUser.role.toUpperCase()}
                </Tag>
              </div>
            </div>
            <div>
              <Text type="secondary">Créé le</Text>
              <div className="text-base font-semibold text-slate-900">
                {formatDate(selectedUser.createdAt)}
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
};

export default Users;
