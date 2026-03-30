import { useMemo, useState } from "react";
import {
  Button,
  Card,
  Form,
  Input,
  Modal,
  Popconfirm,
  Space,
  Table,
  Typography,
  message,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  ArrowLeftOutlined,
  BankOutlined,
  CalendarOutlined,
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  PlusOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import {
  Banque,
  useCreateBanqueMutation,
  useDeleteBanqueMutation,
  useGetBanquesQuery,
  useUpdateBanqueMutation,
} from "../../redux/slices/banqueSlice";

const { Title, Text } = Typography;

const surfaceCardClass =
  "overflow-hidden rounded-[24px] border-0 shadow-[0_16px_40px_rgba(15,23,42,0.07)]";

const tableClassName =
  "[&_.ant-table]:bg-transparent [&_.ant-table-container]:!border-0 [&_.ant-table-thead>tr>th]:!border-b [&_.ant-table-thead>tr>th]:!border-slate-200 [&_.ant-table-thead>tr>th]:!bg-slate-100/80 [&_.ant-table-thead>tr>th]:!py-4 [&_.ant-table-thead>tr>th]:!text-[11px] [&_.ant-table-thead>tr>th]:!font-semibold [&_.ant-table-thead>tr>th]:!uppercase [&_.ant-table-thead>tr>th]:!tracking-[0.18em] [&_.ant-table-tbody>tr>td]:!border-slate-100 [&_.ant-table-tbody>tr>td]:!py-4";

const darkGlassButtonClass =
  "border-white/20 bg-white/10 text-white hover:!border-white/35 hover:!bg-white/15 hover:!text-white";

const gradientActionButtonClass =
  "rounded-full border-0 bg-gradient-to-r from-emerald-500 via-emerald-600 to-cyan-600 shadow-[0_16px_32px_rgba(5,150,105,0.28)]";

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("fr-FR");
};

interface BanqueFormValues {
  nom: string;
}

interface ActionErrorShape {
  data?: {
    message?: string;
    errors?: Array<{ msg?: string }>;
  };
  error?: string;
  message?: string;
}

const getErrorMessage = (error: unknown, fallback: string) => {
  if (typeof error !== "object" || error === null) {
    return fallback;
  }

  const normalized = error as ActionErrorShape;
  return (
    normalized.data?.message ||
    normalized.data?.errors?.[0]?.msg ||
    normalized.error ||
    normalized.message ||
    fallback
  );
};

const sortBanquesByName = (items: Banque[]) =>
  [...items].sort((first, second) =>
    first.nom.localeCompare(second.nom, "fr", { sensitivity: "base" })
  );

const BanquesPage = () => {
  const { data, isFetching } = useGetBanquesQuery();
  const [createBanque, { isLoading: creating }] = useCreateBanqueMutation();
  const [updateBanque, { isLoading: updating }] = useUpdateBanqueMutation();
  const [deleteBanque, { isLoading: deleting }] = useDeleteBanqueMutation();

  const [form] = Form.useForm<BanqueFormValues>();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBanque, setEditingBanque] = useState<Banque | null>(null);
  const [selectedBanque, setSelectedBanque] = useState<Banque | null>(null);
  const [search, setSearch] = useState("");

  const banques = useMemo(() => sortBanquesByName(data?.banques ?? []), [data?.banques]);

  const filteredBanques = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return banques;

    return banques.filter((banque) => banque.nom.toLowerCase().includes(term));
  }, [banques, search]);

  const listMetrics = useMemo(
    () => ({
      totalCount: banques.length,
      visibleCount: filteredBanques.length,
    }),
    [banques.length, filteredBanques.length]
  );

  const openCreateModal = () => {
    setEditingBanque(null);
    form.resetFields();
    setModalOpen(true);
  };

  const openEditModal = (record: Banque) => {
    setEditingBanque(record);
    form.setFieldsValue({ nom: record.nom });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingBanque(null);
    form.resetFields();
  };

  const handleSubmit = async (values: BanqueFormValues) => {
    const payload = {
      nom: values.nom.trim(),
      numeroCompte: "",
      telephone: "",
      adresse: "",
      responsable: "",
    };

    try {
      if (editingBanque) {
        const updatedBanque = await updateBanque({
          id: editingBanque.id,
          data: payload,
        }).unwrap();

        if (selectedBanque?.id === updatedBanque.id) {
          setSelectedBanque(updatedBanque);
        }

        message.success("Banque mise à jour");
      } else {
        await createBanque(payload).unwrap();
        message.success("Banque créée");
      }

      closeModal();
    } catch (error: unknown) {
      message.error(getErrorMessage(error, "Une erreur est survenue. Réessaie."));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteBanque(id).unwrap();

      if (selectedBanque?.id === id) {
        setSelectedBanque(null);
      }

      message.success("Banque supprimée");
    } catch (error: unknown) {
      message.error(
        getErrorMessage(
          error,
          "Suppression impossible. Vérifie les comptes ou chèques liés à cette banque."
        )
      );
    }
  };

  const banqueColumns: ColumnsType<Banque> = [
    {
      title: "Nom",
      dataIndex: "nom",
      key: "nom",
      sorter: (first, second) =>
        first.nom.localeCompare(second.nom, "fr", { sensitivity: "base" }),
      render: (_value, record) => (
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 via-cyan-500 to-slate-700 text-white shadow-md">
            <BankOutlined />
          </div>
          <div className="min-w-0">
            <Text strong className="!block !text-base !text-slate-900">
              {record.nom}
            </Text>
            <Text type="secondary" className="!block text-xs">
              Référentiel bancaire
            </Text>
          </div>
        </div>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 190,
      render: (_value, record) => (
        <Space>
          <Button size="small" icon={<EyeOutlined />} onClick={() => setSelectedBanque(record)}>
            Ouvrir
          </Button>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEditModal(record)}>
            Modifier
          </Button>
          <Popconfirm
            title="Supprimer cette banque ?"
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

  return (
    <div className="space-y-6 p-6">
      {!selectedBanque ? (
        <>
          <div className="relative overflow-hidden rounded-[26px] border border-slate-200 bg-gradient-to-br from-slate-950 via-slate-900 to-teal-900 px-5 py-4 shadow-[0_18px_56px_rgba(15,23,42,0.16)]">
            <div className="pointer-events-none absolute -right-10 top-0 h-40 w-40 rounded-full bg-emerald-400/10 blur-3xl" />
            <div className="pointer-events-none absolute left-0 top-10 h-40 w-40 rounded-full bg-cyan-400/10 blur-3xl" />
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
              <div className="max-w-2xl">
                <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-200 backdrop-blur">
                  <BankOutlined />
                  Référentiel bancaire
                </div>
                <Title level={3} style={{ margin: 0, color: "#f8fafc" }}>
                  Gestion des banques
                </Title>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-200/85">
                  Liste simplifiée et lisible: chaque banque garde uniquement son nom pour une
                  consultation rapide et propre.
                </p>
              </div>

              <span className="text-xs font-medium text-slate-200/80">
                {listMetrics.visibleCount} visible{listMetrics.visibleCount > 1 ? "s" : ""}
              </span>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Banques enregistrées
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {listMetrics.totalCount}
                  </p>
                </div>
                <div className="rounded-2xl bg-cyan-50 p-3 text-cyan-700">
                  <BankOutlined />
                </div>
              </div>
            </div>

            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Résultats visibles
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {listMetrics.visibleCount}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Filtrés en direct selon la recherche.
                  </p>
                </div>
                <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-700">
                  <SearchOutlined />
                </div>
              </div>
            </div>
          </div>

          <Card
            className={`border-0 ${surfaceCardClass}`}
            title={
              <div className="flex flex-col gap-4 py-1">
                <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                  <div>
                    <span className="block text-base font-semibold text-slate-900">
                      Liste des banques
                    </span>
                    <span className="block text-xs font-medium text-slate-500">
                      Affichage épuré avec le nom seulement, pour une lecture plus nette.
                    </span>
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <Input
                      prefix={<SearchOutlined />}
                      placeholder="Rechercher une banque par nom"
                      allowClear
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      className="w-full sm:w-[320px]"
                    />
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                      {listMetrics.visibleCount} visible{listMetrics.visibleCount > 1 ? "s" : ""}
                    </span>
                    <Button
                      type="primary"
                      icon={<PlusOutlined />}
                      onClick={openCreateModal}
                      className={gradientActionButtonClass}
                    >
                      Nouvelle banque
                    </Button>
                  </div>
                </div>
              </div>
            }
          >
            <Table
              rowKey="id"
              dataSource={filteredBanques}
              columns={banqueColumns}
              loading={isFetching}
              pagination={{ pageSize: 10, hideOnSinglePage: filteredBanques.length <= 10 }}
              className={tableClassName}
              rowClassName={(_, index) =>
                `${index % 2 === 0 ? "bg-white" : "bg-slate-50/40"} cursor-pointer transition-colors hover:!bg-emerald-50/70`
              }
              onRow={(record) => ({
                onClick: () => setSelectedBanque(record),
              })}
              locale={{
                emptyText: (
                  <div className="py-10 text-center">
                    <p className="text-sm font-semibold text-slate-700">
                      Aucune banque trouvée
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Ajuste la recherche ou ajoute une nouvelle banque.
                    </p>
                  </div>
                ),
              }}
            />
          </Card>
        </>
      ) : (
        <>
          <div className="relative overflow-hidden rounded-[26px] border border-slate-200 bg-gradient-to-br from-slate-950 via-slate-900 to-teal-900 px-5 py-4 shadow-[0_18px_56px_rgba(15,23,42,0.16)]">
            <div className="pointer-events-none absolute -right-10 top-0 h-40 w-40 rounded-full bg-emerald-400/10 blur-3xl" />
            <div className="pointer-events-none absolute left-0 top-10 h-40 w-40 rounded-full bg-cyan-400/10 blur-3xl" />
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
              <div className="max-w-3xl">
                <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-200 backdrop-blur">
                  <BankOutlined />
                  Fiche banque
                </div>
                <Title level={3} style={{ margin: 0, color: "#f8fafc" }}>
                  {selectedBanque.nom}
                </Title>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-200/85">
                  Fiche volontairement simplifiée pour rester cohérente avec le référentiel
                  bancaire actuel.
                </p>
              </div>

              <Space wrap>
                <Button
                  icon={<ArrowLeftOutlined />}
                  onClick={() => setSelectedBanque(null)}
                  className={darkGlassButtonClass}
                >
                  Retour aux banques
                </Button>
                <Button
                  icon={<EditOutlined />}
                  onClick={() => openEditModal(selectedBanque)}
                  className="rounded-full border-0 bg-white text-slate-900 shadow-sm hover:!bg-slate-100"
                >
                  Modifier
                </Button>
              </Space>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Nom affiché
                  </p>
                  <p className="mt-2 text-lg font-semibold text-slate-950">
                    {selectedBanque.nom}
                  </p>
                </div>
                <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-700">
                  <BankOutlined />
                </div>
              </div>
            </div>

            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Créée le
                  </p>
                  <p className="mt-2 text-lg font-semibold text-slate-950">
                    {formatDate(selectedBanque.createdAt)}
                  </p>
                </div>
                <div className="rounded-2xl bg-cyan-50 p-3 text-cyan-700">
                  <CalendarOutlined />
                </div>
              </div>
            </div>
          </div>

          <Card
            className={`border-0 ${surfaceCardClass}`}
            title={
              <div>
                <span className="block text-base font-semibold text-slate-900">
                  Lecture rapide
                </span>
                <span className="block text-xs font-medium text-slate-500">
                  Référentiel allégé pour éviter les champs vides et garder une fiche propre.
                </span>
              </div>
            }
          >
            <div className="rounded-[22px] border border-dashed border-emerald-200 bg-emerald-50/70 px-4 py-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-700">
                Banque
              </p>
              <p className="mt-3 text-xl font-semibold text-slate-950">{selectedBanque.nom}</p>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Cette fiche n&apos;affiche plus les anciens champs annexes pour rester claire,
                cohérente et facile à parcourir.
              </p>
            </div>
          </Card>
        </>
      )}

      <Modal
        open={modalOpen}
        title={editingBanque ? "Modifier la banque" : "Ajouter une banque"}
        onCancel={closeModal}
        footer={null}
        destroyOnClose
      >
        <Form layout="vertical" form={form} onFinish={handleSubmit}>
          <Form.Item
            label="Nom"
            name="nom"
            rules={[
              { required: true, message: "Nom obligatoire" },
              { min: 2, message: "Minimum 2 caractères" },
            ]}
          >
            <Input placeholder="Ex: Banque Centrale" />
          </Form.Item>

          <Form.Item>
            <Space style={{ width: "100%", justifyContent: "flex-end" }}>
              <Button onClick={closeModal}>Annuler</Button>
              <Button type="primary" htmlType="submit" loading={creating || updating}>
                {editingBanque ? "Mettre à jour" : "Enregistrer"}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default BanquesPage;
