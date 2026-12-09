import { doc, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { getTodayDateKey } from '../types/crm';

export async function ensureStandProfile(uid: string, displayName?: string | null): Promise<void> {
  const standRef = doc(db, 'stands', uid);
  const safeName = displayName?.trim()
    ? `Puesto de ${displayName.trim().split(' ')[0]}`.slice(0, 80)
    : 'Puesto La Brasa';

  try {
    await setDoc(standRef, {
      ownerId: uid,
      name: safeName,
      dailyGoal: 18000,
      currency: 'DOP',
      seeded: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `stands/${uid}`);
  }
}

/**
 * Siembra un catálogo inicial de 10 documentos en Pesos Dominicanos (DOP)
 * con hamburguesas, hot dogs, pollo, papas, bebidas, cliente, promo, insumo y pedido mixto.
 */
export async function seedSampleCatalog(uid: string): Promise<void> {
  const today = getTodayDateKey();
  const batch = writeBatch(db);

  try {
    const c1 = doc(db, 'stands', uid, 'combos', 'combo_burger_clasica');
    batch.set(c1, {
      ownerId: uid,
      name: 'Hamburguesa Clásica con Papas',
      category: 'Hamburguesas',
      price: 380,
      cost: 135,
      imageKey: 'burger',
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const c2 = doc(db, 'stands', uid, 'combos', 'combo_smash_doble');
    batch.set(c2, {
      ownerId: uid,
      name: 'Combo Doble Smash & Tocino',
      category: 'Hamburguesas',
      price: 495,
      cost: 185,
      imageKey: 'burger',
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const c3 = doc(db, 'stands', uid, 'combos', 'combo_perro_bacon');
    batch.set(c3, {
      ownerId: uid,
      name: 'Combo Perro Bacon & Cebolla',
      category: 'Hot Dogs',
      price: 345,
      cost: 120,
      imageKey: 'hotdog',
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const c4 = doc(db, 'stands', uid, 'combos', 'combo_pollo_crujiente');
    batch.set(c4, {
      ownerId: uid,
      name: 'Burger de Pollo Crujiente',
      category: 'Pollo',
      price: 425,
      cost: 150,
      imageKey: 'pollo',
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const c5 = doc(db, 'stands', uid, 'combos', 'combo_papas_aros');
    batch.set(c5, {
      ownerId: uid,
      name: 'Papas Fritas + Aros de Cebolla',
      category: 'Acompañamientos',
      price: 215,
      cost: 60,
      imageKey: 'papas',
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const c6 = doc(db, 'stands', uid, 'combos', 'combo_refresco_artesanal');
    batch.set(c6, {
      ownerId: uid,
      name: 'Refresco Artesanal 500ml',
      category: 'Bebidas',
      price: 95,
      cost: 28,
      imageKey: 'bebida',
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const cust1Ref = doc(db, 'stands', uid, 'customers', 'cli_sofia_mendoza');
    batch.set(cust1Ref, {
      ownerId: uid,
      name: 'Sofía Mendoza',
      phone: '809 482 9034',
      favoriteCombo: 'Combo Doble Smash & Tocino',
      preferences: 'Sin cebolla cruda, aderezo chipotle aparte',
      visitsCount: 9,
      totalSpent: 4455,
      loyaltyTier: 'VIP',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const promoRef = doc(db, 'stands', uid, 'promotions', 'promo_frecuente15');
    batch.set(promoRef, {
      ownerId: uid,
      title: '15% en Combos para Frecuentes',
      code: 'BRASA15',
      discountPercent: 15,
      targetTier: 'Frecuente',
      active: true,
      redemptions: 4,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const inv1Ref = doc(db, 'stands', uid, 'inventory', 'inv_carne_smash');
    batch.set(inv1Ref, {
      ownerId: uid,
      name: 'Carne Smash 120g',
      unit: 'porciones',
      currentStock: 42,
      minStock: 25,
      peakDemandPerHour: 18,
      supplier: 'Carnes del Norte',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const order1Ref = doc(db, 'stands', uid, 'orders', 'ped_101');
    batch.set(order1Ref, {
      ownerId: uid,
      orderNumber: 'PED-101',
      customerId: 'cli_sofia_mendoza',
      customerName: 'Sofía Mendoza',
      itemsSummary: '2x Combo Doble Smash & Tocino, 1x Refresco Artesanal 500ml',
      items: [
        {
          comboId: 'combo_smash_doble',
          comboName: 'Combo Doble Smash & Tocino',
          qty: 2,
          unitPrice: 495,
          unitCost: 185,
        },
        {
          comboId: 'combo_refresco_artesanal',
          comboName: 'Refresco Artesanal 500ml',
          qty: 1,
          unitPrice: 95,
          unitCost: 28,
        },
      ],
      itemCount: 3,
      totalAmount: 1085,
      totalCost: 398,
      discountAmount: 0,
      promoCode: '',
      paymentMethod: 'Mixto',
      paymentSplits: [
        { method: 'Efectivo', amount: 600 },
        { method: 'Transferencia', amount: 485 },
      ],
      channel: 'Mostrador',
      status: 'Entregado',
      hourSlot: 14,
      dateKey: today,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const standRef = doc(db, 'stands', uid);
    batch.update(standRef, {
      seeded: true,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stands/${uid}`);
  }
}
