import { collection, doc, getDocs, getDoc, setDoc, deleteDoc, query, where } from 'firebase/firestore';
import { db } from '../firebase';

export interface MigrationReport {
  success: boolean;
  dryRun: boolean;
  migratedCounts: {
    areas: number;
    customers: number;
    reservations: number;
    settings: number;
    smart_alerts: number;
    tables: number;
  };
  warnings: string[];
}

/**
 * Migration helper to transition restaurant-owned collections to `restaurants/{restaurantId}/{subcollection}/{docId}`.
 */
export async function migrateRestaurantDataToSubcollections(dryRun: boolean = true): Promise<MigrationReport> {
  const report: MigrationReport = {
    success: true,
    dryRun,
    migratedCounts: { areas: 0, customers: 0, reservations: 0, settings: 0, smart_alerts: 0, tables: 0 },
    warnings: [],
  };

  try {
    const restaurantsSnap = await getDocs(collection(db, 'restaurants'));
    const restaurantIds: string[] = restaurantsSnap.docs.map(d => d.id);
    if (!restaurantIds.includes('main')) restaurantIds.push('main');
    if (!restaurantIds.includes('dinemaster-bistro')) restaurantIds.push('dinemaster-bistro');
    if (!restaurantIds.includes('bela-italia')) restaurantIds.push('bela-italia');

    const subcollections = ['areas', 'customers', 'reservations', 'settings', 'smart_alerts', 'tables'] as const;

    for (const subcol of subcollections) {
      try {
        const rootSnap = await getDocs(collection(db, subcol));
        for (const docSnap of rootSnap.docs) {
          const docData = docSnap.data();
          const restId = docData.restaurantId || docData.restaurantSlug || (subcol === 'settings' ? docSnap.id : null);

          if (!restId || !restaurantIds.includes(restId)) {
            report.warnings.push(`Document ${subcol}/${docSnap.id} has ambiguous or missing restaurant ownership (restaurantId: ${restId}). Skipping automatic move.`);
            continue;
          }

          const targetRef = doc(db, 'restaurants', restId, subcol, docSnap.id);
          report.migratedCounts[subcol]++;

          if (!dryRun) {
            await setDoc(targetRef, { ...docData, restaurantId: restId, migratedAt: new Date().toISOString() }, { merge: true });
          }
        }
      } catch (colErr: any) {
        report.warnings.push(`Error migrating collection ${subcol}: ${colErr?.message}`);
      }
    }
  } catch (err: any) {
    report.success = false;
    report.warnings.push(`Migration fatal error: ${err?.message}`);
  }

  return report;
}
