import { useMemo, useState } from "react";
import {
  Alert,
  Button,
  Col,
  Form,
  Input,
  Row,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Typography,
  message,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  AppstoreOutlined,
  ApartmentOutlined,
  ExperimentOutlined,
  GoldOutlined,
  PlusOutlined,
  ShopOutlined,
  SwapOutlined,
} from "@ant-design/icons";
import NumericInput from "../../components/ui/NumericInput";
import {
  ProductionBatchEntity,
  SiteEntity,
  StockLocationEntity,
  StockLotEntity,
  StockTransferEntity,
  TransformationBatchEntity,
  VenteEntity,
  useCreateStockTransferMutation,
  useCreateLocationMutation,
  useCreateProductionMutation,
  useCreateSiteMutation,
  useCreateTransformationMutation,
  useCreateVenteMutation,
  useGetLocationsQuery,
  useGetLotsQuery,
  useGetProductionsQuery,
  useGetSitesQuery,
  useGetStockTransfersQuery,
  useGetTransformationsQuery,
  useGetVentesQuery,
  useUpdateLocationMutation,
  useUpdateSiteMutation,
} from "../../redux/slices/stockSlice";
import { useGetDemandesQuery } from "../../redux/slices/demandeDepenseSlice";
import {
  gradientActionButtonClass,
  MiningEntityTableCard,
  MiningHeroCard,
  MiningMetricCard,
  MiningModalActions,
  MiningModalFrame,
  MiningWorkspaceCard,
  tableClassName,
  whiteButtonClass,
} from "./components/MiningShared";

const { Text } = Typography;

const currency = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const decimal = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 3,
});

const formatMoney = (value?: number | null) => `${currency.format(Number(value || 0))} UM`;
const formatQuantity = (value?: number | null, unit?: string | null) =>
  `${decimal.format(Number(value || 0))}${unit ? ` ${unit}` : ""}`;
const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("fr-FR");
};

const getErrorMessage = (error: any, fallback: string) => {
  if (Array.isArray(error?.data?.errors) && error.data.errors.length > 0) {
    return error.data.errors.map((item: { msg?: string }) => item.msg).join(" | ");
  }

  return error?.data?.message || error?.error || fallback;
};

const statusOptions = [
  { label: "Actif", value: "actif" },
  { label: "Suspendu", value: "suspendu" },
  { label: "Fermé", value: "ferme" },
];

const transformationTypeOptions = [
  { label: "Brut vers raffiné", value: "brut_vers_raffine" },
  { label: "Tri", value: "tri" },
  { label: "Fusion", value: "fusion" },
  { label: "Autre", value: "autre" },
];

const ProductionPage = () => {
  const { data: sitesData, isFetching: sitesLoading } = useGetSitesQuery();
  const { data: locationsData, isFetching: locationsLoading } = useGetLocationsQuery();
  const { data: productionsData, isFetching: productionsLoading } = useGetProductionsQuery();
  const { data: lotsData, isFetching: lotsLoading } = useGetLotsQuery();
  const { data: transfersData, isFetching: transfersLoading } = useGetStockTransfersQuery();
  const { data: transformationsData, isFetching: transformationsLoading } =
    useGetTransformationsQuery();
  const { data: ventesData, isFetching: ventesLoading } = useGetVentesQuery();
  const { data: demandesData, isFetching: demandesLoading } = useGetDemandesQuery();

  const [createSite, { isLoading: creatingSite }] = useCreateSiteMutation();
  const [updateSite, { isLoading: updatingSite }] = useUpdateSiteMutation();
  const [createLocation, { isLoading: creatingLocation }] = useCreateLocationMutation();
  const [updateLocation, { isLoading: updatingLocation }] = useUpdateLocationMutation();
  const [createProduction, { isLoading: creatingProduction }] = useCreateProductionMutation();
  const [createStockTransfer, { isLoading: creatingTransfer }] = useCreateStockTransferMutation();
  const [createTransformation, { isLoading: creatingTransformation }] =
    useCreateTransformationMutation();
  const [createVente, { isLoading: creatingVente }] = useCreateVenteMutation();

  const [siteModalOpen, setSiteModalOpen] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [productionModalOpen, setProductionModalOpen] = useState(false);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transformationModalOpen, setTransformationModalOpen] = useState(false);
  const [venteModalOpen, setVenteModalOpen] = useState(false);

  const [editingSite, setEditingSite] = useState<SiteEntity | null>(null);
  const [editingLocation, setEditingLocation] = useState<StockLocationEntity | null>(null);

  const [siteForm] = Form.useForm();
  const [locationForm] = Form.useForm();
  const [productionForm] = Form.useForm();
  const [transferForm] = Form.useForm();
  const [transformationForm] = Form.useForm();
  const [venteForm] = Form.useForm();

  const sites = sitesData?.sites ?? [];
  const locations = locationsData?.locations ?? [];
  const productions = productionsData?.productions ?? [];
  const lots = lotsData?.lots ?? [];
  const transfers = transfersData?.transfers ?? [];
  const transformations = transformationsData?.transformations ?? [];
  const ventes = ventesData?.ventes ?? [];
  const demandes = demandesData?.demandes ?? [];

  const selectedProductionSiteId = Form.useWatch("siteId", productionForm);
  const selectedDemandeIds = Form.useWatch("linkedDemandeIds", productionForm) || [];

  const activeSites = useMemo(() => sites.filter((site) => site.statut === "actif"), [sites]);
  const activeLocations = useMemo(
    () => locations.filter((location) => location.statut === "actif"),
    [locations]
  );
  const availableLots = useMemo(
    () => lots.filter((lot) => lot.statut !== "epuise" && lot.quantiteDisponible > 0),
    [lots]
  );
  const availableDemandesForProduction = useMemo(
    () =>
      demandes.filter(
        (demande) =>
          demande.statut === "payee" &&
          !demande.productionBatchId &&
          (!selectedProductionSiteId || !demande.siteId || demande.siteId === selectedProductionSiteId)
      ),
    [demandes, selectedProductionSiteId]
  );

  const siteOptions = useMemo(
    () =>
      activeSites.map((site) => ({
        label: `${site.code} - ${site.nom}`,
        value: site.id,
      })),
    [activeSites]
  );

  const locationOptions = useMemo(
    () =>
      activeLocations.map((location) => ({
        label: `${location.code} - ${location.nom}${location.site?.nom ? ` (${location.site.nom})` : ""}`,
        value: location.id,
      })),
    [activeLocations]
  );

  const lotOptions = useMemo(
    () =>
      availableLots.map((lot) => ({
        label: `${lot.code} - ${lot.itemLabel || "Lot"} - reste ${formatQuantity(
          lot.quantiteDisponible,
          lot.uniteMesure
        )}`,
        value: lot.id,
      })),
    [availableLots]
  );
  const demandeOptions = useMemo(
    () =>
      availableDemandesForProduction.map((demande) => ({
        label: `${demande.numeroDemande} - ${demande.typeDepense} - ${formatMoney(
          Number(demande.montantPaye || 0)
        )}`,
        value: demande.id,
      })),
    [availableDemandesForProduction]
  );
  const transferLotOptions = useMemo(
    () =>
      availableLots.map((lot) => ({
        label: `${lot.code} - ${lot.location?.nom || "Sans lieu"} - ${formatQuantity(
          lot.quantiteDisponible,
          lot.uniteMesure
        )}`,
        value: lot.id,
      })),
    [availableLots]
  );
  const selectedDemandesSummary = useMemo(() => {
    const selectedIds = Array.isArray(selectedDemandeIds) ? selectedDemandeIds : [];
    const selectedRecords = availableDemandesForProduction.filter((demande) =>
      selectedIds.includes(demande.id)
    );

    return {
      count: selectedRecords.length,
      total: selectedRecords.reduce((sum, demande) => sum + Number(demande.montantPaye || 0), 0),
    };
  }, [availableDemandesForProduction, selectedDemandeIds]);

  const metrics = useMemo(
    () => ({
      activeSites: activeSites.length,
      activeLocations: activeLocations.length,
      openLots: availableLots.length,
      totalProduction: productions.reduce((sum, item) => sum + Number(item.quantiteBrute || 0), 0),
      totalTransformations: transformations.length,
      totalVentesNet: ventes.reduce((sum, item) => sum + Number(item.montantNet || 0), 0),
    }),
    [
      activeLocations.length,
      activeSites.length,
      availableLots.length,
      productions,
      transformations.length,
      ventes,
    ]
  );

  const openSiteModal = (site?: SiteEntity) => {
    setEditingSite(site || null);
    siteForm.resetFields();
    siteForm.setFieldsValue(
      site
        ? site
        : {
            statut: "actif",
          }
    );
    setSiteModalOpen(true);
  };

  const openLocationModal = (location?: StockLocationEntity) => {
    setEditingLocation(location || null);
    locationForm.resetFields();
    locationForm.setFieldsValue(
      location
        ? {
            ...location,
            siteId: location.siteId || undefined,
          }
        : {
            statut: "actif",
          }
    );
    setLocationModalOpen(true);
  };

  const siteColumns: ColumnsType<SiteEntity> = [
    {
      title: "Site",
      key: "nom",
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Text strong>{record.nom}</Text>
          <Text type="secondary">{record.code}</Text>
        </Space>
      ),
    },
    {
      title: "Type",
      dataIndex: "type",
      key: "type",
      render: (value) =>
        value ? <Tag color="blue">{value}</Tag> : <Text type="secondary">—</Text>,
    },
    {
      title: "Statut",
      dataIndex: "statut",
      key: "statut",
      render: (value) => (
        <Tag color={value === "actif" ? "green" : value === "suspendu" ? "orange" : "red"}>
          {value}
        </Tag>
      ),
    },
    {
      title: "Région",
      dataIndex: "region",
      key: "region",
      render: (value) => value || "—",
    },
    {
      title: "Actions",
      key: "actions",
      render: (_, record) => (
        <Button size="small" onClick={() => openSiteModal(record)}>
          Modifier
        </Button>
      ),
    },
  ];

  const locationColumns: ColumnsType<StockLocationEntity> = [
    {
      title: "Lieu",
      key: "nom",
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Text strong>{record.nom}</Text>
          <Text type="secondary">{record.code}</Text>
        </Space>
      ),
    },
    {
      title: "Type",
      dataIndex: "type",
      key: "type",
      render: (value) =>
        value ? <Tag color="cyan">{value}</Tag> : <Text type="secondary">—</Text>,
    },
    {
      title: "Site",
      key: "site",
      render: (_, record) => record.site?.nom || "—",
    },
    {
      title: "Responsable",
      dataIndex: "responsable",
      key: "responsable",
      render: (value) => value || "—",
    },
    {
      title: "Statut",
      dataIndex: "statut",
      key: "statut",
      render: (value) => (
        <Tag color={value === "actif" ? "green" : value === "suspendu" ? "orange" : "red"}>
          {value}
        </Tag>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      render: (_, record) => (
        <Button size="small" onClick={() => openLocationModal(record)}>
          Modifier
        </Button>
      ),
    },
  ];

  const productionColumns: ColumnsType<ProductionBatchEntity> = [
    {
      title: "Lot prod.",
      key: "referenceLot",
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Text strong>{record.referenceLot}</Text>
          <Text type="secondary">{formatDate(record.dateProduction)}</Text>
        </Space>
      ),
    },
    {
      title: "Site",
      key: "site",
      render: (_, record) => record.site?.nom || "—",
    },
    {
      title: "Matière",
      key: "matiere",
      render: (_, record) => record.matiere?.nom || "—",
    },
    {
      title: "Quantité",
      key: "quantite",
      render: (_, record) => formatQuantity(record.quantiteBrute, record.uniteMesure),
    },
    {
      title: "Coût total",
      dataIndex: "coutTotal",
      key: "coutTotal",
      render: (value) => formatMoney(value),
    },
    {
      title: "Dépenses liées",
      key: "demandes",
      render: (_, record) => `${record.demandes?.length || 0}`,
    },
    {
      title: "Statut",
      dataIndex: "statut",
      key: "statut",
      render: (value) => <Tag color="green">{value}</Tag>,
    },
  ];

  const lotColumns: ColumnsType<StockLotEntity> = [
    {
      title: "Lot",
      key: "code",
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Text strong>{record.code}</Text>
          <Text type="secondary">{record.itemLabel || record.itemType}</Text>
        </Space>
      ),
    },
    {
      title: "Lieu",
      key: "location",
      render: (_, record) => record.location?.nom || "—",
    },
    {
      title: "Disponible",
      key: "disponible",
      render: (_, record) => formatQuantity(record.quantiteDisponible, record.uniteMesure),
    },
    {
      title: "Coût unitaire",
      dataIndex: "coutUnitaire",
      key: "coutUnitaire",
      render: (value) => formatMoney(value),
    },
    {
      title: "Statut",
      dataIndex: "statut",
      key: "statut",
      render: (value) => (
        <Tag color={value === "ouvert" ? "green" : value === "bloque" ? "orange" : "red"}>
          {value}
        </Tag>
      ),
    },
  ];

  const transferColumns: ColumnsType<StockTransferEntity> = [
    {
      title: "Transfert",
      key: "reference",
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Text strong>{record.reference}</Text>
          <Text type="secondary">{formatDate(record.dateTransfert)}</Text>
        </Space>
      ),
    },
    {
      title: "Lot",
      key: "stockLot",
      render: (_, record) => record.stockLot?.code || "—",
    },
    {
      title: "Source",
      key: "sourceLocation",
      render: (_, record) => record.sourceLocation?.nom || "—",
    },
    {
      title: "Destination",
      key: "destinationLocation",
      render: (_, record) => record.destinationLocation?.nom || "—",
    },
    {
      title: "Qté",
      key: "quantite",
      render: (_, record) => formatQuantity(record.quantite, record.uniteMesure),
    },
    {
      title: "Transport",
      dataIndex: "transportCost",
      key: "transportCost",
      render: (value) => formatMoney(value),
    },
    {
      title: "Responsable",
      dataIndex: "responsable",
      key: "responsable",
      render: (value) => value || "—",
    },
  ];

  const transformationColumns: ColumnsType<TransformationBatchEntity> = [
    {
      title: "Référence",
      dataIndex: "reference",
      key: "reference",
    },
    {
      title: "Type",
      dataIndex: "typeTransformation",
      key: "typeTransformation",
      render: (value) => <Tag color="purple">{value}</Tag>,
    },
    {
      title: "Entrée",
      key: "inputQuantite",
      render: (_, record) => formatQuantity(record.inputQuantite, "kg"),
    },
    {
      title: "Sortie",
      key: "outputQuantite",
      render: (_, record) => formatQuantity(record.outputQuantite, "kg"),
    },
    {
      title: "Perte %",
      dataIndex: "pertePct",
      key: "pertePct",
      render: (value) => `${decimal.format(Number(value || 0))}%`,
    },
  ];

  const venteColumns: ColumnsType<VenteEntity> = [
    {
      title: "Vente",
      key: "numeroVente",
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Text strong>{record.numeroVente}</Text>
          <Text type="secondary">{record.clientNom}</Text>
        </Space>
      ),
    },
    {
      title: "Date",
      dataIndex: "dateVente",
      key: "dateVente",
      render: (value) => formatDate(value),
    },
    {
      title: "Net",
      dataIndex: "montantNet",
      key: "montantNet",
      render: (value) => formatMoney(value),
    },
    {
      title: "Reste",
      dataIndex: "resteAEncaisser",
      key: "resteAEncaisser",
      render: (value) => formatMoney(value),
    },
    {
      title: "Statut",
      dataIndex: "statut",
      key: "statut",
      render: (value) => (
        <Tag color={value === "encaissee" ? "green" : value === "annulee" ? "red" : "blue"}>
          {value}
        </Tag>
      ),
    },
  ];

  const handleSiteSubmit = async (values: Partial<SiteEntity>) => {
    try {
      if (editingSite) {
        await updateSite({ id: editingSite.id, data: values }).unwrap();
        message.success("Site mis à jour");
      } else {
        await createSite(values).unwrap();
        message.success("Site créé");
      }
      setSiteModalOpen(false);
      setEditingSite(null);
      siteForm.resetFields();
    } catch (error) {
      message.error(getErrorMessage(error, "Impossible d'enregistrer le site"));
    }
  };

  const handleLocationSubmit = async (values: Partial<StockLocationEntity>) => {
    try {
      if (editingLocation) {
        await updateLocation({ id: editingLocation.id, data: values }).unwrap();
        message.success("Emplacement mis à jour");
      } else {
        await createLocation(values).unwrap();
        message.success("Emplacement créé");
      }
      setLocationModalOpen(false);
      setEditingLocation(null);
      locationForm.resetFields();
    } catch (error) {
      message.error(getErrorMessage(error, "Impossible d'enregistrer l'emplacement"));
    }
  };

  const handleProductionSubmit = async (values: Record<string, unknown>) => {
    try {
      await createProduction(values).unwrap();
      message.success("Production enregistrée");
      setProductionModalOpen(false);
      productionForm.resetFields();
    } catch (error) {
      message.error(getErrorMessage(error, "Impossible d'enregistrer la production"));
    }
  };

  const handleTransferSubmit = async (values: Record<string, unknown>) => {
    try {
      const stockLotId = String(values.stockLotId || "");
      if (!stockLotId) {
        message.error("Le lot à transférer est requis.");
        return;
      }

      await createStockTransfer({
        id: stockLotId,
        data: {
          locationId: values.locationId,
          responsable: values.responsable,
          transporteur: values.transporteur,
          transportCost: Number(values.transportCost || 0),
          notes: values.notes,
        },
      }).unwrap();

      message.success("Transfert enregistré");
      setTransferModalOpen(false);
      transferForm.resetFields();
    } catch (error) {
      message.error(getErrorMessage(error, "Impossible d'enregistrer le transfert"));
    }
  };

  const handleTransformationSubmit = async (values: Record<string, unknown>) => {
    try {
      await createTransformation(values).unwrap();
      message.success("Transformation enregistrée");
      setTransformationModalOpen(false);
      transformationForm.resetFields();
    } catch (error) {
      message.error(getErrorMessage(error, "Impossible d'enregistrer la transformation"));
    }
  };

  const handleVenteSubmit = async (values: any) => {
    try {
      const lignes = (values.lignes || []).map((line: any) => ({
        stockLotId: line.stockLotId,
        quantite: Number(line.quantite || 0),
        prixUnitaire: Number(line.prixUnitaire || 0),
        purete: line.purete !== undefined ? Number(line.purete) : undefined,
        notes: line.notes,
      }));
      const montantBrutEstime = lignes.reduce(
        (sum: number, line: any) => sum + Number(line.quantite || 0) * Number(line.prixUnitaire || 0),
        0
      );
      const frais = Number(values.frais || 0);
      const montantNetEstime = Number((montantBrutEstime - frais).toFixed(2));

      if (montantNetEstime < 0) {
        message.error("Les frais ne peuvent pas dépasser le montant brut de la vente.");
        return;
      }

      await createVente({
        ...values,
        lignes,
      }).unwrap();
      message.success("Vente enregistrée");
      setVenteModalOpen(false);
      venteForm.resetFields();
    } catch (error) {
      message.error(getErrorMessage(error, "Impossible d'enregistrer la vente"));
    }
  };

  const tabItems = [
    {
      key: "sites",
      label: "Sites",
      children: (
        <MiningEntityTableCard
          searchSlot={
            <Alert
              type="info"
              showIcon
              message="Les sites servent maintenant de pivot pour la production, les lieux de stockage et les futurs coûts d'exploitation."
              className="rounded-2xl"
            />
          }
          actionSlot={
            <Button icon={<PlusOutlined />} className={gradientActionButtonClass} type="primary" onClick={() => openSiteModal()}>
              Nouveau site
            </Button>
          }
        >
          <Table
            rowKey="id"
            columns={siteColumns}
            dataSource={sites}
            loading={sitesLoading}
            className={tableClassName}
            pagination={{ pageSize: 6, showSizeChanger: false }}
          />
        </MiningEntityTableCard>
      ),
    },
    {
      key: "locations",
      label: "Lieux",
      children: (
        <MiningEntityTableCard
          searchSlot={
            <Alert
              type="warning"
              showIcon
              message="Le stock n'est plus seulement global: chaque lot doit vivre dans un lieu physique."
              className="rounded-2xl"
            />
          }
          actionSlot={
            <Button icon={<PlusOutlined />} className={gradientActionButtonClass} type="primary" onClick={() => openLocationModal()}>
              Nouvel emplacement
            </Button>
          }
        >
          <Table
            rowKey="id"
            columns={locationColumns}
            dataSource={locations}
            loading={locationsLoading}
            className={tableClassName}
            pagination={{ pageSize: 6, showSizeChanger: false }}
          />
        </MiningEntityTableCard>
      ),
    },
    {
      key: "production",
      label: "Production",
      children: (
        <Space direction="vertical" size={12} style={{ width: "100%" }}>
          <MiningEntityTableCard
            searchSlot={
              <Text type="secondary">
                Chaque production crée maintenant un lot traçable avec site, lieu, matière, quantité et coût.
              </Text>
            }
            actionSlot={
              <Button icon={<PlusOutlined />} className={gradientActionButtonClass} type="primary" onClick={() => setProductionModalOpen(true)}>
                Nouvelle production
              </Button>
            }
          >
            <Table
              rowKey="id"
              columns={productionColumns}
              dataSource={productions}
              loading={productionsLoading}
              className={tableClassName}
              pagination={{ pageSize: 6, showSizeChanger: false }}
            />
          </MiningEntityTableCard>

          <MiningEntityTableCard
            searchSlot={<Text type="secondary">Vue des lots disponibles par lieu avec coût et quantité restante.</Text>}
            actionSlot={
              <Space>
                <Button icon={<SwapOutlined />} className={whiteButtonClass} onClick={() => setTransferModalOpen(true)}>
                  Transférer un lot
                </Button>
                <Button icon={<PlusOutlined />} className={whiteButtonClass} onClick={() => setTransformationModalOpen(true)}>
                  Transformer un lot
                </Button>
              </Space>
            }
          >
            <Table
              rowKey="id"
              columns={lotColumns}
              dataSource={lots}
              loading={lotsLoading}
              className={tableClassName}
              pagination={{ pageSize: 6, showSizeChanger: false }}
            />
          </MiningEntityTableCard>
        </Space>
      ),
    },
    {
      key: "transferts",
      label: "Transferts",
      children: (
        <MiningEntityTableCard
          searchSlot={
            <Text type="secondary">
              Les transferts gardent la trace du lot, du lieu source, du lieu destination, du responsable et du coût logistique.
            </Text>
          }
          actionSlot={
            <Button
              icon={<SwapOutlined />}
              className={gradientActionButtonClass}
              type="primary"
              onClick={() => setTransferModalOpen(true)}
            >
              Nouveau transfert
            </Button>
          }
        >
          <Table
            rowKey="id"
            columns={transferColumns}
            dataSource={transfers}
            loading={transfersLoading}
            className={tableClassName}
            pagination={{ pageSize: 6, showSizeChanger: false }}
          />
        </MiningEntityTableCard>
      ),
    },
    {
      key: "transformations",
      label: "Transformations",
      children: (
        <MiningEntityTableCard
          searchSlot={
            <Text type="secondary">
              Chaque transformation garde la trace du lot source, du lot de sortie et de la perte.
            </Text>
          }
          actionSlot={
            <Button
              icon={<PlusOutlined />}
              className={gradientActionButtonClass}
              type="primary"
              onClick={() => setTransformationModalOpen(true)}
            >
              Nouvelle transformation
            </Button>
          }
        >
          <Table
            rowKey="id"
            columns={transformationColumns}
            dataSource={transformations}
            loading={transformationsLoading}
            className={tableClassName}
            pagination={{ pageSize: 6, showSizeChanger: false }}
          />
        </MiningEntityTableCard>
      ),
    },
    {
      key: "ventes",
      label: "Ventes",
      children: (
        <MiningEntityTableCard
          searchSlot={<Text type="secondary">Les ventes consomment de vrais lots et calculent le net à encaisser.</Text>}
          actionSlot={
            <Button
              icon={<PlusOutlined />}
              className={gradientActionButtonClass}
              type="primary"
              onClick={() => {
                venteForm.setFieldsValue({ lignes: [{}] });
                setVenteModalOpen(true);
              }}
            >
              Nouvelle vente
            </Button>
          }
        >
          <Table
            rowKey="id"
            columns={venteColumns}
            dataSource={ventes}
            loading={ventesLoading}
            className={tableClassName}
            pagination={{ pageSize: 6, showSizeChanger: false }}
          />
        </MiningEntityTableCard>
      ),
    },
  ];

  return (
    <div className="space-y-3 p-4">
      <MiningHeroCard
        badges={
          <Space wrap size={6}>
            <span className="inline-flex items-center rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-200 backdrop-blur">
              Production
            </span>
            <span className="inline-flex items-center rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-semibold text-slate-100 backdrop-blur">
              site → lieu → matière → lot → sortie
            </span>
          </Space>
        }
        title="Production"
        description="Vue simplifiée de la production: on suit le site, le lieu, la matière, les lots, les transformations et les ventes."
      />

      <Alert
        type="info"
        showIcon
        message="Traçabilité essentielle"
        description="Pour chaque enregistrement, saisis le site, le lieu physique, le responsable, la matière, les dépenses réelles liées et la sortie finale via transfert, transformation ou vente."
        className="rounded-2xl"
      />

      {!sites.length || !locations.length ? (
        <Alert
          type="warning"
          showIcon
          message="Commence par créer au moins un site actif et un emplacement actif avant d'enregistrer une production."
          className="rounded-2xl"
        />
      ) : null}

      <Row gutter={[10, 10]}>
        <Col xs={24} md={12} xl={8}>
          <MiningMetricCard
            title="Sites actifs"
            value={`${metrics.activeSites}`}
            helper="Zones opérationnelles ouvertes"
            icon={<ApartmentOutlined />}
            accentClass="bg-cyan-100 text-cyan-700"
            backgroundClass="bg-gradient-to-br from-white to-cyan-50"
          />
        </Col>
        <Col xs={24} md={12} xl={8}>
          <MiningMetricCard
            title="Lieux actifs"
            value={`${metrics.activeLocations}`}
            helper="Emplacements physiques suivis"
            icon={<AppstoreOutlined />}
            accentClass="bg-emerald-100 text-emerald-700"
            backgroundClass="bg-gradient-to-br from-white to-emerald-50"
          />
        </Col>
        <Col xs={24} md={12} xl={8}>
          <MiningMetricCard
            title="Lots ouverts"
            value={`${metrics.openLots}`}
            helper="Lots encore disponibles"
            icon={<GoldOutlined />}
            accentClass="bg-amber-100 text-amber-700"
            backgroundClass="bg-gradient-to-br from-white to-amber-50"
          />
        </Col>
        <Col xs={24} md={12} xl={8}>
          <MiningMetricCard
            title="Production suivie"
            value={formatQuantity(metrics.totalProduction, "kg")}
            helper="Volume cumulé des batches"
            icon={<ExperimentOutlined />}
            accentClass="bg-purple-100 text-purple-700"
            backgroundClass="bg-gradient-to-br from-white to-purple-50"
          />
        </Col>
        <Col xs={24} md={12} xl={8}>
          <MiningMetricCard
            title="Transformations"
            value={`${metrics.totalTransformations}`}
            helper="Conversions déjà enregistrées"
            icon={<AppstoreOutlined />}
            accentClass="bg-indigo-100 text-indigo-700"
            backgroundClass="bg-gradient-to-br from-white to-indigo-50"
          />
        </Col>
        <Col xs={24} md={12} xl={8}>
          <MiningMetricCard
            title="Ventes nettes"
            value={formatMoney(metrics.totalVentesNet)}
            helper="Total net enregistré"
            icon={<ShopOutlined />}
            accentClass="bg-rose-100 text-rose-700"
            backgroundClass="bg-gradient-to-br from-white to-rose-50"
          />
        </Col>
      </Row>

      <MiningWorkspaceCard
        title="Suivi de production"
        subtitle="Chaque enregistrement doit permettre de savoir où la matière se trouve, quelle quantité existe et comment elle est sortie."
      >
        <Tabs defaultActiveKey="sites" items={tabItems} />
      </MiningWorkspaceCard>

      <MiningModalFrame
        open={siteModalOpen}
        title={editingSite ? "Modifier le site" : "Nouveau site"}
        subtitle="Un site pilote les besoins, la production et la traçabilité."
        onCancel={() => {
          setSiteModalOpen(false);
          setEditingSite(null);
          siteForm.resetFields();
        }}
      >
        <Form layout="vertical" form={siteForm} onFinish={handleSiteSubmit}>
          <Form.Item name="code" label="Code">
            <Input placeholder="SITE-001" />
          </Form.Item>
          <Form.Item name="nom" label="Nom" rules={[{ required: true, message: "Nom requis" }]}>
            <Input />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="type" label="Type de site">
                <Input placeholder="Mine, usine, dépôt..." />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="statut" label="Statut" rules={[{ required: true }]}>
                <Select options={statusOptions} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="region" label="Région">
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="responsable" label="Responsable">
                <Input />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="notes" label="Notes">
            <Input.TextArea rows={3} />
          </Form.Item>
          <MiningModalActions onCancel={() => setSiteModalOpen(false)} loading={creatingSite || updatingSite} submitLabel="Enregistrer" />
        </Form>
      </MiningModalFrame>

      <MiningModalFrame
        open={locationModalOpen}
        title={editingLocation ? "Modifier l'emplacement" : "Nouvel emplacement"}
        subtitle="Un lieu physique porte les lots, les transfos et les ventes."
        onCancel={() => {
          setLocationModalOpen(false);
          setEditingLocation(null);
          locationForm.resetFields();
        }}
      >
        <Form layout="vertical" form={locationForm} onFinish={handleLocationSubmit}>
          <Form.Item name="code" label="Code">
            <Input placeholder="LOC-001" />
          </Form.Item>
          <Form.Item name="nom" label="Nom" rules={[{ required: true, message: "Nom requis" }]}>
            <Input />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="siteId" label="Site">
                <Select allowClear options={siteOptions} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="responsable" label="Responsable" rules={[{ required: true, message: "Responsable requis" }]}>
                <Input placeholder="Nom du gardien ou responsable" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="type" label="Type de lieu">
                <Input placeholder="Dépôt, transit, coffre..." />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="statut" label="Statut" rules={[{ required: true }]}>
                <Select options={statusOptions} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="description" label="Description">
            <Input />
          </Form.Item>
          <MiningModalActions onCancel={() => setLocationModalOpen(false)} loading={creatingLocation || updatingLocation} submitLabel="Enregistrer" />
        </Form>
      </MiningModalFrame>

      <MiningModalFrame
        open={productionModalOpen}
        title="Nouvelle production"
        subtitle="La production crée un batch et un lot traçable."
        onCancel={() => {
          setProductionModalOpen(false);
          productionForm.resetFields();
        }}
      >
        <Form
          layout="vertical"
          form={productionForm}
          onFinish={handleProductionSubmit}
          initialValues={{ uniteMesure: "kg", linkedDemandeIds: [] }}
        >
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="siteId" label="Site" rules={[{ required: true }]}>
                <Select options={siteOptions} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="locationId" label="Emplacement" rules={[{ required: true }]}>
                <Select options={locationOptions} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="matiereNom"
            label="Matière"
            rules={[{ required: true, message: "La matière est requise" }]}
          >
            <Input placeholder="Or, cuivre, quartz..." />
          </Form.Item>
          <Row gutter={12}>
            <Col span={24}>
              <Alert
                type="info"
                showIcon
                className="mb-4 rounded-2xl"
                message="Seuls les besoins payés apparaissent ici"
                description="Les besoins créés en brouillon restent dans le module Besoins. Ce sélecteur ne propose que les besoins déjà payés à imputer à la production."
              />
              <Form.Item name="linkedDemandeIds" label="Dépenses payées liées">
                <Select
                  mode="multiple"
                  allowClear
                  loading={demandesLoading}
                  options={demandeOptions}
                  placeholder="Sélectionne les besoins déjà payés à imputer à cette production"
                />
              </Form.Item>
            </Col>
          </Row>
          <Alert
            type="info"
            showIcon
            className="mb-4 rounded-2xl"
            message={`Coût calculé automatiquement: ${formatMoney(selectedDemandesSummary.total)}`}
            description={
              selectedDemandesSummary.count > 0
                ? `${selectedDemandesSummary.count} dépense(s) payée(s) seront rattachées à ce batch.`
                : "Aucune dépense liée sélectionnée: le batch sera créé avec un coût nul."
            }
          />
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="quantiteBrute" label="Quantité produite" rules={[{ required: true }]}>
                <NumericInput min={0.001} className="w-full" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="teneurEstimee" label="Teneur estimée">
                <NumericInput min={0} className="w-full" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="uniteMesure" label="Unité">
                <Input placeholder="kg" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="qualite" label="Qualité">
                <Input />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="notes" label="Notes">
            <Input.TextArea rows={3} />
          </Form.Item>
          <MiningModalActions onCancel={() => setProductionModalOpen(false)} loading={creatingProduction} submitLabel="Créer le batch" />
        </Form>
      </MiningModalFrame>

      <MiningModalFrame
        open={transferModalOpen}
        title="Nouveau transfert"
        subtitle="Déplace un lot entre deux lieux avec une trace de responsabilité et de transport."
        onCancel={() => {
          setTransferModalOpen(false);
          transferForm.resetFields();
        }}
      >
        <Form layout="vertical" form={transferForm} onFinish={handleTransferSubmit}>
          <Form.Item name="stockLotId" label="Lot" rules={[{ required: true, message: "Lot requis" }]}>
            <Select options={transferLotOptions} />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item
                name="locationId"
                label="Lieu destination"
                rules={[{ required: true, message: "Destination requise" }]}
              >
                <Select options={locationOptions} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="responsable" label="Responsable">
                <Input placeholder="Qui remet ou déplace le lot ?" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="transporteur" label="Transporteur">
                <Input placeholder="Nom du transporteur" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="transportCost" label="Coût transport">
                <NumericInput min={0} className="w-full" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="notes" label="Notes">
            <Input.TextArea rows={3} />
          </Form.Item>
          <MiningModalActions onCancel={() => setTransferModalOpen(false)} loading={creatingTransfer} submitLabel="Créer le transfert" />
        </Form>
      </MiningModalFrame>

      <MiningModalFrame
        open={transformationModalOpen}
        title="Nouvelle transformation"
        subtitle="Convertit un lot d'entrée en lot de sortie et enregistre la perte."
        onCancel={() => {
          setTransformationModalOpen(false);
          transformationForm.resetFields();
        }}
      >
        <Form layout="vertical" form={transformationForm} onFinish={handleTransformationSubmit}>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="siteId" label="Site" rules={[{ required: true }]}>
                <Select options={siteOptions} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="locationId" label="Lieu source" rules={[{ required: true }]}>
                <Select options={locationOptions} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="locationDestinationId" label="Lieu destination">
                <Select allowClear options={locationOptions} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="typeTransformation" label="Type">
                <Select options={transformationTypeOptions} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="inputLotId" label="Lot source" rules={[{ required: true }]}>
            <Select options={lotOptions} />
          </Form.Item>
          <Form.Item
            name="outputMatiereNom"
            label="Matière de sortie"
            rules={[{ required: true, message: "La matière de sortie est requise" }]}
          >
            <Input placeholder="Produit obtenu" />
          </Form.Item>
          <Row gutter={12}>
            <Col span={8}>
              <Form.Item name="inputQuantite" label="Quantité entrée" rules={[{ required: true }]}>
                <NumericInput min={0.001} className="w-full" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="outputQuantite" label="Quantité sortie" rules={[{ required: true }]}>
                <NumericInput min={0} className="w-full" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="coutTransformation" label="Coût transfo">
                <NumericInput min={0} className="w-full" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="outputQualite" label="Qualité sortie">
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="outputUniteMesure" label="Unité sortie">
                <Input placeholder="kg" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="outputPurete" label="Pureté sortie">
            <NumericInput min={0} className="w-full" />
          </Form.Item>
          <Form.Item name="notes" label="Notes">
            <Input.TextArea rows={3} />
          </Form.Item>
          <MiningModalActions onCancel={() => setTransformationModalOpen(false)} loading={creatingTransformation} submitLabel="Transformer" />
        </Form>
      </MiningModalFrame>

      <MiningModalFrame
        open={venteModalOpen}
        title="Nouvelle vente"
        subtitle="Une vente consomme un ou plusieurs lots réels."
        onCancel={() => {
          setVenteModalOpen(false);
          venteForm.resetFields();
        }}
      >
        <Form layout="vertical" form={venteForm} onFinish={handleVenteSubmit} initialValues={{ lignes: [{}] }}>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="siteId" label="Site">
                <Select allowClear options={siteOptions} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="locationId" label="Emplacement">
                <Select allowClear options={locationOptions} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="clientNom" label="Client" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="destination" label="Destination">
                <Input />
              </Form.Item>
            </Col>
          </Row>
          <Form.List name="lignes">
            {(fields) => (
              <Space direction="vertical" size={8} style={{ width: "100%" }}>
                {fields.map((field) => (
                  <Row gutter={12} key={field.key}>
                    <Col span={10}>
                      <Form.Item
                        {...field}
                        name={[field.name, "stockLotId"]}
                        label="Lot"
                        rules={[{ required: true }]}
                      >
                        <Select options={lotOptions} />
                      </Form.Item>
                    </Col>
                    <Col span={5}>
                      <Form.Item
                        {...field}
                        name={[field.name, "quantite"]}
                        label="Qté"
                        rules={[{ required: true }]}
                      >
                        <NumericInput min={0.001} className="w-full" />
                      </Form.Item>
                    </Col>
                    <Col span={5}>
                      <Form.Item
                        {...field}
                        name={[field.name, "prixUnitaire"]}
                        label="Prix unit."
                        rules={[{ required: true }]}
                      >
                        <NumericInput min={0} className="w-full" />
                      </Form.Item>
                    </Col>
                    <Col span={4}>
                      <Form.Item {...field} name={[field.name, "purete"]} label="Pureté">
                        <NumericInput min={0} className="w-full" />
                      </Form.Item>
                    </Col>
                  </Row>
                ))}
              </Space>
            )}
          </Form.List>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="frais" label="Frais">
                <NumericInput min={0} className="w-full" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Alert
                type="info"
                showIcon
                message="L'encaissement réel se fera depuis la trésorerie"
                description="La vente est créée ici, puis son encaissement est écrit dans la caisse ou le compte bancaire avec une trace financière distincte."
                className="rounded-2xl"
              />
            </Col>
          </Row>
          <Form.Item name="notes" label="Notes">
            <Input.TextArea rows={3} />
          </Form.Item>
          <MiningModalActions onCancel={() => setVenteModalOpen(false)} loading={creatingVente} submitLabel="Créer la vente" />
        </Form>
      </MiningModalFrame>

    </div>
  );
};

export default ProductionPage;
