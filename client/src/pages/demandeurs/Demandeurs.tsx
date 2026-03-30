import { useMemo, useState } from "react";
import {
  Button,
  Card,
  Descriptions,
  Drawer,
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
import NumericInput from "../../components/ui/NumericInput";
import {
  TeamOutlined,
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  SearchOutlined,
  EyeOutlined,
  PhoneOutlined,
  IdcardOutlined,
  DollarCircleOutlined,
  SafetyOutlined,
  UserOutlined,
  CalendarOutlined,
} from "@ant-design/icons";
import {
  Demandeur,
  useGetDemandeursQuery,
  useGetDemandeurStatsQuery,
  useCreateDemandeurMutation,
  useUpdateDemandeurMutation,
  useDeleteDemandeurMutation,
} from "../../redux/slices/demandeurSlice";

const { Title, Text } = Typography;

const statutColor: Record<string, string> = {
  actif: "green",
  inactif: "volcano",
};

const paiementLabel: Record<string, string> = {
  cheque: "Cheque",
  virement: "Virement",
  especes: "Espèces",
  retrait_caisse: "Retrait caisse",
};

const paiementColor: Record<string, string> = {
  cheque: "gold",
  virement: "blue",
  especes: "green",
  retrait_caisse: "purple",
};

const typeColor: Record<string, string> = {
  demandeur: "cyan",
  employe: "geekblue",
};

const currency = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const formatMoney = (value: number | string | null | undefined) =>
  `${currency.format(Number(value || 0))} UM`;

const surfaceCardClass =
  "rounded-[24px] border border-slate-200/80 bg-white shadow-[0_16px_40px_rgba(15,23,42,0.07)]";

const statCardClass =
  "rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]";

const tableClassName =
  "[&_.ant-table]:bg-transparent [&_.ant-table-container]:!border-0 [&_.ant-table-thead>tr>th]:!border-b [&_.ant-table-thead>tr>th]:!border-slate-200 [&_.ant-table-thead>tr>th]:!bg-slate-100/85 [&_.ant-table-thead>tr>th]:!py-4 [&_.ant-table-thead>tr>th]:!text-[11px] [&_.ant-table-thead>tr>th]:!font-semibold [&_.ant-table-thead>tr>th]:!uppercase [&_.ant-table-thead>tr>th]:!tracking-[0.18em] [&_.ant-table-tbody>tr>td]:!border-slate-100 [&_.ant-table-tbody>tr>td]:!py-4";

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getInitials = (record: Demandeur) =>
  `${record.prenom?.[0] || ""}${record.nom?.[0] || ""}`.toUpperCase() || "EM";

const DemandeursPage = () => {
  const { data, isFetching } = useGetDemandeursQuery();
  const { data: statsData } = useGetDemandeurStatsQuery();
  const [createDemandeur, { isLoading: creating }] = useCreateDemandeurMutation();
  const [updateDemandeur, { isLoading: updating }] = useUpdateDemandeurMutation();
  const [deleteDemandeur, { isLoading: deleting }] = useDeleteDemandeurMutation();

  const [form] = Form.useForm();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Demandeur | null>(null);
  const [search, setSearch] = useState("");
  const [filterStatut, setFilterStatut] = useState<string | undefined>();
  const [filterType, setFilterType] = useState<string | undefined>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selected, setSelected] = useState<Demandeur | null>(null);
  const selectedStatut = Form.useWatch("statut", form);

  const demandeurs = data?.demandeurs ?? [];
  const stats = statsData?.stats;

  const masseSalariale = useMemo(
    () =>
      demandeurs.reduce((sum, item) => sum + Number(item.salaire || 0), 0),
    [demandeurs]
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return demandeurs.filter((d) => {
      const matchText =
        term.length === 0 ||
        [
          d.nom,
          d.prenom,
          d.telephone || "",
          d.departement || "",
          d.poste || "",
          d.typeEmploye || "",
        ]
          .join(" ")
          .toLowerCase()
          .includes(term);
      const matchStatut = filterStatut ? d.statut === filterStatut : true;
      const matchType = filterType ? d.typeEmploye === filterType : true;
      return matchText && matchStatut && matchType;
    });
  }, [demandeurs, search, filterStatut, filterType]);

  const hasActiveFilters = Boolean(search.trim() || filterStatut || filterType);

  const visibleCount = filtered.length;

  const activeFilteredCount = useMemo(
    () => filtered.filter((item) => item.statut === "actif").length,
    [filtered]
  );

  const inactiveFilteredCount = useMemo(
    () => filtered.filter((item) => item.statut === "inactif").length,
    [filtered]
  );

  const visibleMasseSalariale = useMemo(
    () => filtered.reduce((sum, item) => sum + Number(item.salaire || 0), 0),
    [filtered]
  );

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({
      statut: "actif",
      typeEmploye: "employe",
      salaire: 0,
      methodePaiementSalaire: "virement",
    });
    setModalOpen(true);
  };

  const openEdit = (record: Demandeur) => {
    setEditing(record);
    form.setFieldsValue({
      ...record,
      typeEmploye: record.typeEmploye || "employe",
      statut: record.statut || "actif",
      methodePaiementSalaire: record.methodePaiementSalaire || "virement",
      salaire: Number(record.salaire || 0),
    });
    setModalOpen(true);
  };

  const openDetails = (record: Demandeur) => {
    setSelected(record);
    setDrawerOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
    form.resetFields();
  };

  const handleSubmit = async (values: any) => {
    const payload = {
      ...values,
      nom: values.nom?.trim(),
      prenom: values.prenom?.trim(),
      telephone: values.telephone?.trim() || undefined,
      departement: values.departement?.trim() || undefined,
      poste: values.poste?.trim() || undefined,
      statut: values.statut || "actif",
      typeEmploye: values.typeEmploye || "employe",
      methodePaiementSalaire: values.methodePaiementSalaire || "virement",
      salaire: Number(values.salaire || 0),
    };

    try {
      if (editing) {
        await updateDemandeur({ id: editing.id, data: payload }).unwrap();
        message.success("Employé mis à jour");
      } else {
        await createDemandeur(payload).unwrap();
        message.success("Employé créé");
      }
      closeModal();
    } catch (err: any) {
      const msg = err?.data?.message || err?.error || "Opération impossible";
      message.error(msg);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDemandeur(id).unwrap();
      message.success("Employé supprimé");
    } catch (err: any) {
      const msg = err?.data?.message || err?.error || "Suppression impossible";
      message.error(msg);
    }
  };

  const columns = [
    {
      title: "",
      key: "view",
      width: 48,
      render: (_: any, record: Demandeur) => (
        <Button
          type="text"
          icon={<EyeOutlined />}
          onClick={() => openDetails(record)}
          title="Voir détails"
        />
      ),
    },
    {
      title: "Employé",
      dataIndex: "nom",
      key: "nom",
      width: 240,
      render: (_: any, record: Demandeur) => (
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 via-cyan-500 to-slate-700 text-sm font-bold text-white shadow-md">
            {getInitials(record)}
          </div>
          <div className="min-w-0">
            <Text strong className="!block !text-slate-900">
              {`${record.prenom} ${record.nom}`}
            </Text>
            <Text type="secondary" className="!block truncate">
              Fiche complète dans le détail
            </Text>
          </div>
        </div>
      ),
    },
    {
      title: "Fonction",
      key: "fonction",
      width: 230,
      render: (_: any, record: Demandeur) => (
        <div className="space-y-1">
          <Text strong className="!block !text-slate-800">
            {record.poste || "Poste non défini"}
          </Text>
          <Text type="secondary" className="!block">
            {record.departement || "Département non défini"}
          </Text>
        </div>
      ),
    },
    {
      title: "Salaire",
      key: "remuneration",
      width: 160,
      render: (_: any, record: Demandeur) => (
        <div className="space-y-1">
          <Text strong className="!block !text-slate-900">
            {record.salaire ? formatMoney(record.salaire) : "—"}
          </Text>
          <Text type="secondary" className="!text-xs">
            Paiement visible dans le détail
          </Text>
        </div>
      ),
    },
    {
      title: "Statut",
      key: "profil",
      width: 150,
      render: (_: any, record: Demandeur) => (
        <Space direction="vertical" size={4}>
          <Tag color={typeColor[record.typeEmploye || ""] || "default"}>
            {record.typeEmploye || "—"}
          </Tag>
          <Tag color={statutColor[record.statut] || "default"}>{record.statut}</Tag>
        </Space>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 110,
      render: (_: any, record: Demandeur) => (
        <Space>
          <Button type="text" icon={<EditOutlined />} onClick={() => openEdit(record)} />
          <Popconfirm
            title="Supprimer cet employé ?"
            okText="Oui"
            cancelText="Non"
            onConfirm={() => handleDelete(record.id)}
          >
            <Button type="text" danger icon={<DeleteOutlined />} loading={deleting} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-6 p-6">
      <div className="relative overflow-hidden rounded-[26px] border border-slate-200 bg-gradient-to-br from-slate-950 via-slate-900 to-teal-900 px-5 py-4 shadow-[0_18px_56px_rgba(15,23,42,0.16)]">
        <div className="pointer-events-none absolute -right-10 top-0 h-40 w-40 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="pointer-events-none absolute left-0 top-10 h-40 w-40 rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-2xl">
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-200 backdrop-blur">
              <TeamOutlined />
              Ressources humaines
            </div>
            <Title level={3} style={{ margin: 0, color: "#f8fafc" }}>
              Liste des employés
            </Title>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-200/85">
              Visualisation claire des employés, statuts, modes de paiement et niveaux de rémunération
              avec une lecture plus professionnelle et plus visible.
            </p>
          </div>

          <span className="text-xs font-medium text-slate-200/80">
            {visibleCount} visible{visibleCount > 1 ? "s" : ""}
          </span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className={statCardClass}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                Employés visibles
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-950">
                {visibleCount}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Total base: {stats?.totalDemandeurs ?? data?.total ?? 0}
              </p>
            </div>
            <div className="rounded-2xl bg-cyan-50 p-3 text-cyan-700">
              <TeamOutlined />
            </div>
          </div>
        </div>

        <div className={statCardClass}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                Actifs visibles
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-950">
                {activeFilteredCount}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Total actifs: {stats?.activeDemandeurs ?? 0}
              </p>
            </div>
            <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-700">
              <SafetyOutlined />
            </div>
          </div>
        </div>

        <div className={statCardClass}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                Inactifs visibles
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-950">
                {inactiveFilteredCount}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Total inactifs: {stats?.inactiveDemandeurs ?? 0}
              </p>
            </div>
            <div className="rounded-2xl bg-rose-50 p-3 text-rose-700">
              <UserOutlined />
            </div>
          </div>
        </div>

        <div className={statCardClass}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                Masse visible
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-950">
                {formatMoney(visibleMasseSalariale)}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Masse totale: {formatMoney(masseSalariale)}
              </p>
            </div>
            <div className="rounded-2xl bg-amber-50 p-3 text-amber-700">
              <DollarCircleOutlined />
            </div>
          </div>
        </div>
      </div>

      <Card
        className={`overflow-hidden border-0 ${surfaceCardClass}`}
        title={
          <div className="flex flex-col gap-4 py-1">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <span className="block text-base font-semibold text-slate-900">
                  Répertoire des employés
                </span>
                <span className="block text-xs font-medium text-slate-500">
                  Vue compacte pour la liste, avec les coordonnées et détails complets dans la fiche employé.
                </span>
              </div>

              <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                <Input
                  prefix={<SearchOutlined />}
                  placeholder="Rechercher nom, telephone, poste..."
                  allowClear
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full lg:w-[280px]"
                />
                <Space wrap>
                  <Select
                    placeholder="Filtrer statut"
                    allowClear
                    className="min-w-[150px]"
                    value={filterStatut}
                    onChange={(v) => setFilterStatut(v || undefined)}
                    options={[
                      { value: "actif", label: "Actif" },
                      { value: "inactif", label: "Inactif" },
                    ]}
                  />
                  <Select
                    placeholder="Filtrer type"
                    allowClear
                    className="min-w-[170px]"
                    value={filterType}
                    onChange={(v) => setFilterType(v || undefined)}
                    options={[
                      { value: "demandeur", label: "Demandeur" },
                      { value: "employe", label: "Employé" },
                    ]}
                  />
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={openCreate}
                    className="rounded-full border-0 bg-gradient-to-r from-emerald-500 via-emerald-600 to-cyan-600 shadow-[0_16px_32px_rgba(5,150,105,0.28)]"
                  >
                    Nouvel employé
                  </Button>
                </Space>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                {visibleCount} visible{visibleCount > 1 ? "s" : ""}
              </span>
              {search.trim() ? (
                <span className="rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-700">
                  Recherche: {search.trim()}
                </span>
              ) : null}
              {filterStatut ? (
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  Statut: {filterStatut}
                </span>
              ) : null}
              {filterType ? (
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                  Type: {filterType}
                </span>
              ) : null}
              {hasActiveFilters ? (
                <Button
                  type="link"
                  className="!px-0 !text-slate-500 hover:!text-slate-800"
                  onClick={() => {
                    setSearch("");
                    setFilterStatut(undefined);
                    setFilterType(undefined);
                  }}
                >
                  Réinitialiser les filtres
                </Button>
              ) : null}
            </div>
          </div>
        }
      >
        <Table
          rowKey="id"
          dataSource={filtered}
          columns={columns}
          loading={isFetching}
          pagination={{ pageSize: 8 }}
          className={tableClassName}
          rowClassName={(record: Demandeur, index: number) =>
            `${index % 2 === 0 ? "bg-white" : "bg-slate-50/40"} ${record.statut === "inactif" ? "opacity-80" : ""}`
          }
          locale={{
            emptyText: (
              <div className="py-10 text-center">
                <p className="text-sm font-semibold text-slate-700">Aucun employé trouvé</p>
                <p className="mt-1 text-xs text-slate-500">
                  Ajuste les filtres ou ajoute un nouvel employé.
                </p>
              </div>
            ),
          }}
        />
      </Card>

      <Modal
        open={modalOpen}
        onCancel={closeModal}
        footer={null}
        title={editing ? "Modifier l'employé" : "Ajouter un employé"}
        destroyOnClose
      >
        <Form
          layout="vertical"
          form={form}
          onFinish={handleSubmit}
          initialValues={{ statut: "actif", typeEmploye: "employe", methodePaiementSalaire: "virement" }}
        >
          <Form.Item name="nom" label="Nom" rules={[{ required: true, message: "Nom requis" }]}>
            <Input />
          </Form.Item>
          <Form.Item name="prenom" label="Prénom" rules={[{ required: true, message: "Prénom requis" }]}>
            <Input />
          </Form.Item>
          <Form.Item
            name="telephone"
            label="Téléphone"
            rules={[
              {
                pattern: /^\+?[0-9\s-]{7,20}$/,
                message: "Numéro de téléphone invalide",
              },
            ]}
          >
            <Input type="tel" inputMode="tel" autoComplete="tel" />
          </Form.Item>
          <Form.Item name="departement" label="Département">
            <Input />
          </Form.Item>
          <Form.Item name="poste" label="Poste">
            <Input />
          </Form.Item>
          <Form.Item name="salaire" label="Salaire (UM)">
            <NumericInput
              min={0}
              step={1}
              precision={0}
              style={{ width: "100%" }}
              disabled={selectedStatut === "inactif"}
            />
          </Form.Item>
          <Form.Item name="methodePaiementSalaire" label="Méthode de paiement salaire">
            <Select
              options={[
                { value: "virement", label: "Virement" },
                { value: "cheque", label: "Cheque" },
                { value: "especes", label: "Espèces" },
                { value: "retrait_caisse", label: "Retrait caisse" },
              ]}
            />
          </Form.Item>
          <Form.Item name="statut" label="Statut">
            <Select
              onChange={(value) => {
                if (value === "inactif") {
                  form.setFieldValue("salaire", 0);
                }
              }}
              options={[
                { value: "actif", label: "Actif" },
                { value: "inactif", label: "Inactif" },
              ]}
            />
          </Form.Item>
          <Form.Item
            name="typeEmploye"
            label="Type d'employé"
            initialValue="employe"
            rules={[{ required: true, message: "Le type est obligatoire" }]}
            extra="Tu peux basculer librement entre demandeur et employé."
          >
            <Select
              options={[
                { value: "demandeur", label: "Demandeur" },
                { value: "employe", label: "Employé" },
              ]}
            />
          </Form.Item>
          <Form.Item>
            <Space style={{ width: "100%", justifyContent: "flex-end" }}>
              <Button onClick={closeModal}>Annuler</Button>
              <Button type="primary" htmlType="submit" loading={creating || updating}>
                {editing ? "Mettre à jour" : "Enregistrer"}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        open={drawerOpen}
        onClose={() => {
          setDrawerOpen(false);
          setSelected(null);
        }}
        title="Fiche employé"
        width={520}
      >
        {selected ? (
          <div className="space-y-5">
            <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-gradient-to-br from-slate-950 via-slate-900 to-teal-900 px-5 py-6 shadow-[0_20px_50px_rgba(15,23,42,0.18)]">
              <div className="flex items-start gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-white/10 text-lg font-bold text-white backdrop-blur">
                  {getInitials(selected)}
                </div>
                <div className="min-w-0 flex-1">
                  <Title level={4} style={{ margin: 0, color: "#f8fafc" }}>
                    {`${selected.prenom} ${selected.nom}`}
                  </Title>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Tag color={statutColor[selected.statut] || "default"}>{selected.statut}</Tag>
                    <Tag color={typeColor[selected.typeEmploye || ""] || "default"}>
                      {selected.typeEmploye || "—"}
                    </Tag>
                    <Tag color={paiementColor[selected.methodePaiementSalaire || ""] || "default"}>
                      {paiementLabel[selected.methodePaiementSalaire || ""] || "—"}
                    </Tag>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                  Salaire
                </p>
                <p className="mt-2 font-semibold text-slate-900">
                  {selected.salaire ? formatMoney(selected.salaire) : "—"}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                  Département
                </p>
                <p className="mt-2 font-semibold text-slate-900">
                  {selected.departement || "—"}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                  Créé le
                </p>
                <p className="mt-2 font-semibold text-slate-900">
                  {formatDate(selected.createdAt)}
                </p>
              </div>
            </div>

            <Card
              className="overflow-hidden rounded-[24px] border-0 shadow-[0_14px_36px_rgba(15,23,42,0.08)]"
              title={
                <div>
                  <span className="block text-sm font-semibold text-slate-900">
                    Informations détaillées
                  </span>
                  <span className="block text-xs text-slate-500">
                    Coordonnées, rattachement et conditions de rémunération.
                  </span>
                </div>
              }
              bodyStyle={{ padding: 0 }}
            >
              <Descriptions
                size="small"
                column={1}
                bordered
                labelStyle={{ width: "38%", fontWeight: 600 }}
              >
                <Descriptions.Item label={<Space><PhoneOutlined /> Téléphone</Space>}>
                  {selected.telephone || "—"}
                </Descriptions.Item>
                <Descriptions.Item label={<Space><IdcardOutlined /> Département</Space>}>
                  {selected.departement || "—"}
                </Descriptions.Item>
                <Descriptions.Item label={<Space><UserOutlined /> Poste</Space>}>
                  {selected.poste || "—"}
                </Descriptions.Item>
                <Descriptions.Item label={<Space><DollarCircleOutlined /> Salaire</Space>}>
                  {selected.salaire ? formatMoney(selected.salaire) : "—"}
                </Descriptions.Item>
                <Descriptions.Item label={<Space><SafetyOutlined /> Paiement</Space>}>
                  {paiementLabel[selected.methodePaiementSalaire || ""] || "—"}
                </Descriptions.Item>
                <Descriptions.Item label={<Space><CalendarOutlined /> Statut</Space>}>
                  <Tag color={statutColor[selected.statut] || "default"}>{selected.statut}</Tag>
                </Descriptions.Item>
              </Descriptions>
            </Card>
          </div>
        ) : (
          <Text type="secondary">Sélectionnez une ligne pour afficher les détails.</Text>
        )}
      </Drawer>
    </div>
  );
};

export default DemandeursPage;
