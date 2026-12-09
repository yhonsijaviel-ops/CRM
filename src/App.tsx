import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  signInWithPopup,
  signOut,
} from './lib/firebase';
import { ensureStandProfile, seedSampleCatalog } from './lib/seedData';
import {
  ComboCategory,
  ComboImageKey,
  ComboItem,
  CrmView,
  CurrencyCode,
  Customer,
  FoodTemplate,
  InventoryItem,
  LoyaltyTier,
  OrderRecord,
  OrderStatus,
  Promotion,
  PromoTargetTier,
  StandProfile,
  getTodayDateKey,
} from './types/crm';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginScreen } from './components/LoginScreen';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { NewOrderModal, NewOrderPayload } from './components/NewOrderModal';
import { StandSettingsModal } from './components/StandSettingsModal';
import { DashboardView } from './components/views/DashboardView';
import { OrdersView } from './components/views/OrdersView';
import { CombosView } from './components/views/CombosView';
import { CustomersPromosView } from './components/views/CustomersPromosView';
import { InventoryView } from './components/views/InventoryView';

function CrmAppContent() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [stand, setStand] = useState<StandProfile | null>(null);
  const [combos, setCombos] = useState<ComboItem[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  const [activeView, setActiveView] = useState<CrmView>('resumen');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [newOrderOpen, setNewOrderOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [runtimeError, setRuntimeError] = useState<string | null>(null);

  const creatingStandRef = useRef(false);
  const migratedDopRef = useRef(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setStand(null);
        setCombos([]);
        setCustomers([]);
        setOrders([]);
        setPromotions([]);
        setInventory([]);
        setDataLoading(false);
        creatingStandRef.current = false;
        migratedDopRef.current = false;
      }
    });
    return unsub;
  }, []);

  const uid = user?.emailVerified ? user.uid : null;

  useEffect(() => {
    if (!authReady || !uid) return;
    setDataLoading(true);

    const standRef = doc(db, 'stands', uid);
    const unsubStand = onSnapshot(
      standRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Omit<StandProfile, 'id'>;
          setStand({ id: snap.id, ...data });
          setDataLoading(false);
        } else if (!creatingStandRef.current) {
          creatingStandRef.current = true;
          ensureStandProfile(uid, user?.displayName).catch((err) => {
            creatingStandRef.current = false;
            setRuntimeError(err instanceof Error ? err.message : 'Error inicializando puesto.');
          });
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `stands/${uid}`);
      },
    );

    return unsubStand;
  }, [authReady, uid, user?.displayName]);

  useEffect(() => {
    if (!uid || !stand || migratedDopRef.current) return;
    if (stand.currency === 'MXN') {
      migratedDopRef.current = true;
      updateDoc(doc(db, 'stands', uid), {
        name: stand.name,
        currency: 'DOP',
        dailyGoal: stand.dailyGoal === 4500 ? 18000 : stand.dailyGoal,
        updatedAt: serverTimestamp(),
      }).catch((error) => {
        handleFirestoreError(error, OperationType.UPDATE, `stands/${uid}`);
      });
    }
  }, [uid, stand]);

  useEffect(() => {
    if (!authReady || !uid || !stand) return;

    const combosQ = query(
      collection(db, 'stands', uid, 'combos'),
      where('ownerId', '==', uid),
      limit(100),
    );
    const customersQ = query(
      collection(db, 'stands', uid, 'customers'),
      where('ownerId', '==', uid),
      limit(150),
    );
    const ordersQ = query(
      collection(db, 'stands', uid, 'orders'),
      where('ownerId', '==', uid),
      limit(200),
    );
    const promosQ = query(
      collection(db, 'stands', uid, 'promotions'),
      where('ownerId', '==', uid),
      limit(50),
    );
    const invQ = query(
      collection(db, 'stands', uid, 'inventory'),
      where('ownerId', '==', uid),
      limit(100),
    );

    const unsubCombos = onSnapshot(
      combosQ,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ComboItem, 'id'>),
        }));
        setCombos(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, `stands/${uid}/combos`);
      },
    );

    const unsubCustomers = onSnapshot(
      customersQ,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Customer, 'id'>),
        }));
        setCustomers(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, `stands/${uid}/customers`);
      },
    );

    const unsubOrders = onSnapshot(
      ordersQ,
      (snap) => {
        const list = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<OrderRecord, 'id'>),
          }))
          .sort((a, b) => {
            const ta = a.createdAt?.toMillis?.() || 0;
            const tb = b.createdAt?.toMillis?.() || 0;
            return tb - ta;
          });
        setOrders(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, `stands/${uid}/orders`);
      },
    );

    const unsubPromos = onSnapshot(
      promosQ,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Promotion, 'id'>),
        }));
        setPromotions(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, `stands/${uid}/promotions`);
      },
    );

    const unsubInv = onSnapshot(
      invQ,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<InventoryItem, 'id'>),
        }));
        setInventory(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, `stands/${uid}/inventory`);
      },
    );

    return () => {
      unsubCombos();
      unsubCustomers();
      unsubOrders();
      unsubPromos();
      unsubInv();
    };
  }, [authReady, uid, stand?.id]);

  const handleSignIn = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setAuthError(
        error instanceof Error
          ? error.message
          : 'No pudimos iniciar sesión con Google. Intenta de nuevo.',
      );
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    try {
      await signOut(auth);
    } catch (error) {
      setRuntimeError(
        error instanceof Error ? error.message : 'Error al cerrar sesión.',
      );
    }
  }, []);

  const handleCreateOrder = useCallback(
    async (payload: NewOrderPayload) => {
      if (!uid) return;
      const batch = writeBatch(db);
      const orderRef = doc(collection(db, 'stands', uid, 'orders'));

      batch.set(orderRef, {
        ownerId: uid,
        orderNumber: payload.orderNumber,
        customerId: payload.customerId,
        customerName: payload.customerName,
        itemsSummary: payload.itemsSummary,
        items: payload.items,
        itemCount: payload.itemCount,
        totalAmount: payload.totalAmount,
        totalCost: payload.totalCost,
        discountAmount: payload.discountAmount,
        promoCode: payload.promoCode,
        paymentMethod: payload.paymentMethod,
        paymentSplits: payload.paymentSplits,
        channel: payload.channel,
        status: 'Pendiente',
        hourSlot: payload.hourSlot,
        dateKey: payload.dateKey,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (payload.matchedCustomer) {
        const nextVisits = payload.matchedCustomer.visitsCount + 1;
        const nextSpent =
          Math.round((payload.matchedCustomer.totalSpent + payload.totalAmount) * 100) / 100;
        const nextTier: LoyaltyTier =
          nextVisits >= 8 ? 'VIP' : nextVisits >= 3 ? 'Frecuente' : payload.matchedCustomer.loyaltyTier;
        const custRef = doc(db, 'stands', uid, 'customers', payload.matchedCustomer.id);
        batch.update(custRef, {
          visitsCount: nextVisits,
          totalSpent: nextSpent,
          loyaltyTier: nextTier,
          updatedAt: serverTimestamp(),
        });
      }

      if (payload.matchedPromo) {
        const promoRef = doc(db, 'stands', uid, 'promotions', payload.matchedPromo.id);
        batch.update(promoRef, {
          redemptions: payload.matchedPromo.redemptions + 1,
          updatedAt: serverTimestamp(),
        });
      }

      try {
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `stands/${uid}/orders`);
      }
    },
    [uid],
  );

  const handleUpdateOrderStatus = useCallback(
    async (orderId: string, nextStatus: OrderStatus) => {
      if (!uid) return;
      const path = `stands/${uid}/orders/${orderId}`;
      try {
        await updateDoc(doc(db, 'stands', uid, 'orders', orderId), {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [uid],
  );

  const handleSaveCombo = useCallback(
    async (
      data: {
        name: string;
        category: ComboCategory;
        price: number;
        cost: number;
        imageKey: ComboImageKey;
        active: boolean;
      },
      editId?: string,
    ) => {
      if (!uid) return;
      if (editId) {
        const path = `stands/${uid}/combos/${editId}`;
        try {
          await updateDoc(doc(db, 'stands', uid, 'combos', editId), {
            ...data,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      } else {
        const ref = doc(collection(db, 'stands', uid, 'combos'));
        try {
          await setDoc(ref, {
            ownerId: uid,
            ...data,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `stands/${uid}/combos/${ref.id}`);
        }
      }
    },
    [uid],
  );

  const handleToggleComboActive = useCallback(
    async (comboId: string, active: boolean) => {
      if (!uid) return;
      try {
        await updateDoc(doc(db, 'stands', uid, 'combos', comboId), {
          active,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `stands/${uid}/combos/${comboId}`);
      }
    },
    [uid],
  );

  const handleDeleteCombo = useCallback(
    async (comboId: string) => {
      if (!uid) return;
      try {
        await deleteDoc(doc(db, 'stands', uid, 'combos', comboId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `stands/${uid}/combos/${comboId}`);
      }
    },
    [uid],
  );

  const handleAddTemplatesBatch = useCallback(
    async (templates: FoodTemplate[]) => {
      if (!uid || templates.length === 0) return;
      const batch = writeBatch(db);
      for (const tpl of templates.slice(0, 10)) {
        const ref = doc(collection(db, 'stands', uid, 'combos'));
        batch.set(ref, {
          ownerId: uid,
          name: tpl.name,
          category: tpl.category,
          price: tpl.price,
          cost: tpl.cost,
          imageKey: tpl.imageKey,
          active: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      try {
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `stands/${uid}/combos`);
      }
    },
    [uid],
  );

  const handleSaveCustomer = useCallback(
    async (
      data: {
        name: string;
        phone: string;
        favoriteCombo: string;
        preferences: string;
        loyaltyTier: LoyaltyTier;
      },
      editId?: string,
    ) => {
      if (!uid) return;
      if (editId) {
        try {
          await updateDoc(doc(db, 'stands', uid, 'customers', editId), {
            ...data,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `stands/${uid}/customers/${editId}`);
        }
      } else {
        const ref = doc(collection(db, 'stands', uid, 'customers'));
        try {
          await setDoc(ref, {
            ownerId: uid,
            ...data,
            visitsCount: 0,
            totalSpent: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `stands/${uid}/customers/${ref.id}`);
        }
      }
    },
    [uid],
  );

  const handleDeleteCustomer = useCallback(
    async (customerId: string) => {
      if (!uid) return;
      try {
        await deleteDoc(doc(db, 'stands', uid, 'customers', customerId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `stands/${uid}/customers/${customerId}`);
      }
    },
    [uid],
  );

  const handleSavePromo = useCallback(
    async (
      data: {
        title: string;
        code: string;
        discountPercent: number;
        targetTier: PromoTargetTier;
        active: boolean;
      },
      editId?: string,
    ) => {
      if (!uid) return;
      if (editId) {
        try {
          await updateDoc(doc(db, 'stands', uid, 'promotions', editId), {
            ...data,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `stands/${uid}/promotions/${editId}`);
        }
      } else {
        const ref = doc(collection(db, 'stands', uid, 'promotions'));
        try {
          await setDoc(ref, {
            ownerId: uid,
            ...data,
            redemptions: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `stands/${uid}/promotions/${ref.id}`);
        }
      }
    },
    [uid],
  );

  const handleTogglePromo = useCallback(
    async (promoId: string, active: boolean) => {
      if (!uid) return;
      try {
        await updateDoc(doc(db, 'stands', uid, 'promotions', promoId), {
          active,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `stands/${uid}/promotions/${promoId}`);
      }
    },
    [uid],
  );

  const handleDeletePromo = useCallback(
    async (promoId: string) => {
      if (!uid) return;
      try {
        await deleteDoc(doc(db, 'stands', uid, 'promotions', promoId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `stands/${uid}/promotions/${promoId}`);
      }
    },
    [uid],
  );

  const handleSaveInventoryItem = useCallback(
    async (
      data: {
        name: string;
        unit: string;
        currentStock: number;
        minStock: number;
        peakDemandPerHour: number;
        supplier: string;
      },
      editId?: string,
    ) => {
      if (!uid) return;
      if (editId) {
        try {
          await updateDoc(doc(db, 'stands', uid, 'inventory', editId), {
            ...data,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `stands/${uid}/inventory/${editId}`);
        }
      } else {
        const ref = doc(collection(db, 'stands', uid, 'inventory'));
        try {
          await setDoc(ref, {
            ownerId: uid,
            ...data,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `stands/${uid}/inventory/${ref.id}`);
        }
      }
    },
    [uid],
  );

  const handleAdjustStock = useCallback(
    async (itemId: string, nextStock: number) => {
      if (!uid) return;
      try {
        await updateDoc(doc(db, 'stands', uid, 'inventory', itemId), {
          currentStock: nextStock,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `stands/${uid}/inventory/${itemId}`);
      }
    },
    [uid],
  );

  const handleDeleteInventoryItem = useCallback(
    async (itemId: string) => {
      if (!uid) return;
      try {
        await deleteDoc(doc(db, 'stands', uid, 'inventory', itemId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `stands/${uid}/inventory/${itemId}`);
      }
    },
    [uid],
  );

  const handleSaveSettings = useCallback(
    async (data: { name: string; dailyGoal: number; currency: CurrencyCode }) => {
      if (!uid) return;
      try {
        await updateDoc(doc(db, 'stands', uid), {
          ...data,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `stands/${uid}`);
      }
    },
    [uid],
  );

  const handleSeedSample = useCallback(async () => {
    if (!uid || stand?.seeded) return;
    await seedSampleCatalog(uid);
  }, [uid, stand?.seeded]);

  const todayOrderCount = useMemo(() => {
    const today = getTodayDateKey();
    return orders.filter((o) => o.dateKey === today && o.status !== 'Cancelado').length;
  }, [orders]);

  const nextOrderSeq = useMemo(() => 101 + orders.length, [orders.length]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
        <p className="text-sm font-medium text-zinc-600">Cargando BrasaCRM...</p>
      </div>
    );
  }

  if (!user || !user.emailVerified) {
    return <LoginScreen onSignIn={handleSignIn} error={authError} />;
  }

  const currency: CurrencyCode = stand?.currency || 'DOP';

  return (
    <div className="min-h-screen bg-zinc-50 flex">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        stand={stand}
        userEmail={user.email}
        onOpenSettings={() => setSettingsOpen(true)}
        onSignOut={handleSignOut}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeView={activeView}
          stand={stand}
          todayOrderCount={todayOrderCount}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNewOrder={() => setNewOrderOpen(true)}
        />

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-8 py-6">
          {runtimeError && (
            <div className="mb-4 p-3.5 rounded-lg border border-red-200 bg-red-50 text-sm text-red-700 flex items-center justify-between gap-4">
              <span>{runtimeError}</span>
              <button
                type="button"
                onClick={() => setRuntimeError(null)}
                className="text-xs font-semibold underline cursor-pointer"
              >
                Ocultar
              </button>
            </div>
          )}

          {activeView === 'resumen' && (
            <DashboardView
              stand={stand}
              orders={orders}
              combos={combos}
              customers={customers}
              promotions={promotions}
              inventory={inventory}
              loading={dataLoading}
              onNewOrder={() => setNewOrderOpen(true)}
              onNavigate={setActiveView}
              onSeedSample={handleSeedSample}
            />
          )}

          {activeView === 'pedidos' && (
            <OrdersView
              orders={orders}
              currency={currency}
              onNewOrder={() => setNewOrderOpen(true)}
              onUpdateStatus={handleUpdateOrderStatus}
            />
          )}

          {activeView === 'combos' && (
            <CombosView
              combos={combos}
              orders={orders}
              currency={currency}
              onSaveCombo={handleSaveCombo}
              onAddTemplatesBatch={handleAddTemplatesBatch}
              onToggleActive={handleToggleComboActive}
              onDeleteCombo={handleDeleteCombo}
            />
          )}

          {activeView === 'clientes' && (
            <CustomersPromosView
              customers={customers}
              promotions={promotions}
              combos={combos}
              currency={currency}
              onSaveCustomer={handleSaveCustomer}
              onDeleteCustomer={handleDeleteCustomer}
              onSavePromo={handleSavePromo}
              onTogglePromo={handleTogglePromo}
              onDeletePromo={handleDeletePromo}
            />
          )}

          {activeView === 'inventario' && (
            <InventoryView
              inventory={inventory}
              onSaveItem={handleSaveInventoryItem}
              onAdjustStock={handleAdjustStock}
              onDeleteItem={handleDeleteInventoryItem}
            />
          )}
        </main>
      </div>

      <NewOrderModal
        open={newOrderOpen}
        onClose={() => setNewOrderOpen(false)}
        combos={combos}
        customers={customers}
        promotions={promotions}
        currency={currency}
        nextOrderSeq={nextOrderSeq}
        onCreateOrder={handleCreateOrder}
        onAddTemplatesBatch={handleAddTemplatesBatch}
      />

      <StandSettingsModal
        open={settingsOpen}
        stand={stand}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveSettings}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CrmAppContent />
    </ErrorBoundary>
  );
}
