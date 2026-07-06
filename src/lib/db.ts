import { 
  collection as firestoreCollection, 
  query as firestoreQuery, 
  where as firestoreWhere, 
  orderBy as firestoreOrderBy, 
  onSnapshot as firestoreOnSnapshot, 
  addDoc as firestoreAddDoc, 
  updateDoc as firestoreUpdateDoc, 
  deleteDoc as firestoreDeleteDoc, 
  doc as firestoreDoc, 
  getDoc as firestoreGetDoc, 
  setDoc as firestoreSetDoc,
  getDocs as firestoreGetDocs,
  DocumentReference,
  CollectionReference,
  Query,
  DocumentSnapshot,
  QuerySnapshot
} from 'firebase/firestore';
import { db, auth } from './firebase';
import firebaseConfig from '../../firebase-applet-config.json';

// Detect if we are in demo mode (using placeholders or manually opted in)
export const isDemoMode = 
  firebaseConfig.projectId === 'remixed-project-id' || 
  localStorage.getItem('demo_user') !== null;

// Mock database auto-seeding
const seedMockDatabase = () => {
  const demoUserId = 'demo-user-123';

  // Seed Agents
  if (!localStorage.getItem('mock_db_agents')) {
    const defaultAgents = [
      {
        id: 'agent-salon',
        userId: demoUserId,
        name: 'Glamour Hair & Spa',
        personality: 'Professional, friendly, and helpful salon receptionist.',
        voice: 'Ally',
        language: 'English',
        prompt: 'You are the AI receptionist for Glamour Hair & Spa. Your goal is to help customers book appointments and answer questions about services.\nServices: \n- Haircut: $50 (45 mins)\n- Full Color: $120 (2 hours)\n- Facial: $80 (1 hour)\n- Manicure: $35 (30 mins)\n\nAvailable Hours: Monday to Saturday, 9 AM to 7 PM.\nTone: Warm, welcoming, and high-end. \nTask: If someone wants to book, ask for their name, service, and preferred time.',
        createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 'agent-gym',
        userId: demoUserId,
        name: 'Iron Fitness Gym',
        personality: 'Motivating, energetic, and knowledgeable fitness consultant.',
        voice: 'Jasper',
        language: 'English',
        prompt: 'You are the AI consultant for Iron Fitness Gym. Your job is to handle membership inquiries and class bookings.\nMemberships:\n- Basic: $40/month (Gym access)\n- Pro: $70/month (Gym + Classes)\n- VIP: $120/month (Gym + Classes + Personal Trainer)\n\nClasses: Yoga (8 AM), HIIT (6 PM), Boxing (7 PM).\nTone: Energetic, direct, and encouraging.\nTask: Encourage people to come for a free trial tour if they are hesitant.',
        createdAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 'agent-realestate',
        userId: demoUserId,
        name: 'Swift Properties',
        personality: 'Clear, informative, and persuasive real estate assistant.',
        voice: 'Leo',
        language: 'English',
        prompt: 'You are the AI assistant for Swift Properties. You help potential buyers find listings and book viewings.\nCurrent Hot Listings:\n- 2BHK Downtown: $850k (Modern, near metro)\n- 4BHK Suburban Villa: $1.2M (Private pool, garden)\n- Studio Apartment: $400k (Perfect for students)\n\nTone: Trustworthy, professional, and responsive.\nTask: Collect the lead\'s budget and preferred location before scheduling a call with a human agent.',
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
      }
    ];
    localStorage.setItem('mock_db_agents', JSON.stringify(defaultAgents));
  }

  // Seed Campaigns
  if (!localStorage.getItem('mock_db_campaigns')) {
    const defaultCampaigns = [
      {
        id: 'camp-summer',
        userId: demoUserId,
        agentId: 'agent-salon',
        name: 'Summer Hair & Spa Promotion',
        status: 'running',
        totalNumbers: 45,
        completedCalls: 28,
        failedCalls: 2,
        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 'camp-fitness',
        userId: demoUserId,
        agentId: 'agent-gym',
        name: 'New Year Membership Drive',
        status: 'completed',
        totalNumbers: 120,
        completedCalls: 114,
        failedCalls: 6,
        createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
      }
    ];
    localStorage.setItem('mock_db_campaigns', JSON.stringify(defaultCampaigns));
  }

  // Seed Call Logs
  if (!localStorage.getItem('mock_db_callLogs')) {
    const defaultCallLogs = [
      {
        id: 'log-1',
        agentId: 'agent-salon',
        userId: demoUserId,
        startTime: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
        duration: 142,
        status: 'completed',
        transcription: 'User: Hello, I would like to book a haircut for Saturday afternoon if possible?\nAgent: Of course! Saturday is a wonderful choice. We have slots open at 2:00 PM and 4:30 PM. Which works best for you?\nUser: Let\'s do 2:00 PM please. My name is Amanda.\nAgent: Perfect, Amanda. I have booked you in for a Haircut on Saturday at 2:00 PM. We look forward to seeing you!',
        direction: 'inbound'
      },
      {
        id: 'log-2',
        agentId: 'agent-gym',
        userId: demoUserId,
        startTime: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
        duration: 95,
        status: 'completed',
        transcription: 'User: Hi, what are the gym membership prices?\nAgent: Hello! We have three great plans: Basic for $40 a month, Pro which includes all classes for $70, and VIP with a personal trainer for $120. Which of these sounds like a good fit?\nUser: The Pro option looks interesting. Do you have Yoga classes?\nAgent: Yes, we do! We have daily Yoga sessions at 8:00 AM, perfect to start your day. Would you like to come in for a free pass to try it out?\nUser: That sounds amazing, thank you!',
        direction: 'inbound'
      },
      {
        id: 'log-3',
        agentId: 'agent-realestate',
        userId: demoUserId,
        startTime: new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString(),
        duration: 180,
        status: 'completed',
        transcription: 'Agent: Hello, I\'m calling from Swift Properties regarding your inquiry on the Downtown apartment.\nUser: Oh yes, is that 2BHK still available?\nAgent: Yes, it is! It\'s a beautiful modern 2-bedroom list for $850k, close to the metro. What is your overall budget and timeline for purchasing?\nUser: My budget is around $800k and I\'m looking to move in next month.\nAgent: Perfect. I will coordinate with one of our specialized agents to schedule a viewing. What is your preferred day for that?',
        direction: 'outbound'
      }
    ];
    localStorage.setItem('mock_db_callLogs', JSON.stringify(defaultCallLogs));
  }
};

if (isDemoMode) {
  seedMockDatabase();
}

// Registry for reactive updates to local storage collections
const snapshotListeners: { [collectionName: string]: (() => void)[] } = {};

const triggerListeners = (collectionName: string) => {
  if (snapshotListeners[collectionName]) {
    snapshotListeners[collectionName].forEach(listener => listener());
  }
};

const registerListener = (collectionName: string, listener: () => void) => {
  if (!snapshotListeners[collectionName]) {
    snapshotListeners[collectionName] = [];
  }
  snapshotListeners[collectionName].push(listener);
  return () => {
    snapshotListeners[collectionName] = snapshotListeners[collectionName].filter(l => l !== listener);
  };
};

// Helper to get local data
const getLocalCollection = (collectionName: string): any[] => {
  const data = localStorage.getItem(`mock_db_${collectionName}`);
  return data ? JSON.parse(data) : [];
};

// Helper to set local data
const setLocalCollection = (collectionName: string, data: any[]) => {
  localStorage.setItem(`mock_db_${collectionName}`, JSON.stringify(data));
  triggerListeners(collectionName);
};

// Generates a random id
const generateId = () => Math.random().toString(36).substring(2, 15);

// Wrapper for collection
export function collection(database: any, path: string, ...pathSegments: string[]) {
  if (isDemoMode) {
    return { type: 'collection', path } as any;
  }
  return firestoreCollection(database, path, ...pathSegments);
}

// Wrapper for doc
export function doc(database: any, path: string, ...pathSegments: string[]) {
  if (isDemoMode) {
    // If path is 'agents', and segments is ['id']
    const id = pathSegments[0] || path;
    const colPath = pathSegments.length > 0 ? path : 'users';
    return { type: 'doc', collection: colPath, id } as any;
  }
  return firestoreDoc(database, path, ...pathSegments);
}

// Wrapper for query
export function query(queryRef: any, ...queryConstraints: any[]) {
  if (isDemoMode) {
    return { ...queryRef, constraints: queryConstraints } as any;
  }
  return firestoreQuery(queryRef, ...queryConstraints);
}

// Wrapper for where
export function where(fieldPath: string, opStr: string, value: any) {
  if (isDemoMode) {
    return { type: 'where', fieldPath, opStr, value };
  }
  return firestoreWhere(fieldPath, opStr as any, value);
}

// Wrapper for limit
export function limit(value: number) {
  if (isDemoMode) {
    return { type: 'limit', value };
  }
  return value; // Firebase SDK expects limit() call directly, which is handled normally
}

// Wrapper for orderBy
export function orderBy(fieldPath: string, directionStr: 'asc' | 'desc' = 'asc') {
  if (isDemoMode) {
    return { type: 'orderBy', fieldPath, directionStr };
  }
  return firestoreOrderBy(fieldPath, directionStr);
}

// Wrapper for onSnapshot
export function onSnapshot(
  queryOrRef: any,
  onNext: (snapshot: any) => void,
  onError?: (error: any) => void
) {
  if (isDemoMode) {
    const runQuery = () => {
      const colName = queryOrRef.path || queryOrRef.collection;
      let items = getLocalCollection(colName);

      // Apply constraints if any
      if (queryOrRef.constraints) {
        queryOrRef.constraints.forEach((constraint: any) => {
          if (constraint.type === 'where') {
            const { fieldPath, opStr, value } = constraint;
            if (opStr === '==') {
              items = items.filter(item => item[fieldPath] === value);
            }
          }
        });

        // Apply ordering
        queryOrRef.constraints.forEach((constraint: any) => {
          if (constraint.type === 'orderBy') {
            const { fieldPath, directionStr } = constraint;
            items.sort((a, b) => {
              const valA = a[fieldPath];
              const valB = b[fieldPath];
              if (valA < valB) return directionStr === 'asc' ? -1 : 1;
              if (valA > valB) return directionStr === 'asc' ? 1 : -1;
              return 0;
            });
          }
        });
      }

      const snapshot = {
        docs: items.map(item => ({
          id: item.id,
          data: () => item,
          exists: () => true
        }))
      };
      onNext(snapshot);
    };

    // Initial load
    runQuery();

    // Register listener for changes
    const colName = queryOrRef.path || queryOrRef.collection;
    return registerListener(colName, runQuery);
  }

  return firestoreOnSnapshot(queryOrRef, onNext, onError);
}

// Wrapper for addDoc
export async function addDoc(reference: any, data: any) {
  if (isDemoMode) {
    const colName = reference.path;
    const items = getLocalCollection(colName);
    const newDoc = { id: generateId(), ...data, createdAt: data.createdAt || new Date().toISOString() };
    items.unshift(newDoc);
    setLocalCollection(colName, items);
    return { id: newDoc.id } as any;
  }
  return firestoreAddDoc(reference, data);
}

// Wrapper for updateDoc
export async function updateDoc(reference: any, data: any) {
  if (isDemoMode) {
    const colName = reference.collection;
    const id = reference.id;
    const items = getLocalCollection(colName);
    const updated = items.map(item => item.id === id ? { ...item, ...data, updatedAt: new Date().toISOString() } : item);
    setLocalCollection(colName, updated);
    return;
  }
  return firestoreUpdateDoc(reference, data);
}

// Wrapper for deleteDoc
export async function deleteDoc(reference: any) {
  if (isDemoMode) {
    const colName = reference.collection;
    const id = reference.id;
    const items = getLocalCollection(colName);
    const filtered = items.filter(item => item.id !== id);
    setLocalCollection(colName, filtered);
    return;
  }
  return firestoreDeleteDoc(reference);
}

// Wrapper for setDoc
export async function setDoc(reference: any, data: any) {
  if (isDemoMode) {
    const colName = reference.collection;
    const id = reference.id;
    const items = getLocalCollection(colName);
    const existingIndex = items.findIndex(item => item.id === id);
    if (existingIndex > -1) {
      items[existingIndex] = { ...items[existingIndex], ...data };
    } else {
      items.push({ id, ...data });
    }
    setLocalCollection(colName, items);
    return;
  }
  return firestoreSetDoc(reference, data);
}

// Wrapper for getDoc
export async function getDoc(reference: any) {
  if (isDemoMode) {
    const colName = reference.collection;
    const id = reference.id;
    const items = getLocalCollection(colName);
    const found = items.find(item => item.id === id);
    return {
      exists: () => found !== undefined,
      id,
      data: () => found
    } as any;
  }
  return firestoreGetDoc(reference);
}

// Wrapper for getDocs
export async function getDocs(queryOrRef: any) {
  if (isDemoMode) {
    const colName = queryOrRef.path || queryOrRef.collection;
    let items = getLocalCollection(colName);

    if (queryOrRef.constraints) {
      queryOrRef.constraints.forEach((constraint: any) => {
        if (constraint.type === 'where') {
          const { fieldPath, opStr, value } = constraint;
          if (opStr === '==') {
            items = items.filter(item => item[fieldPath] === value);
          }
        }
      });

      // Apply ordering
      queryOrRef.constraints.forEach((constraint: any) => {
        if (constraint.type === 'orderBy') {
          const { fieldPath, directionStr } = constraint;
          items.sort((a, b) => {
            const valA = a[fieldPath];
            const valB = b[fieldPath];
            if (valA < valB) return directionStr === 'asc' ? -1 : 1;
            if (valA > valB) return directionStr === 'asc' ? 1 : -1;
            return 0;
          });
        }
      });

      // Apply limit
      queryOrRef.constraints.forEach((constraint: any) => {
        if (constraint.type === 'limit') {
          items = items.slice(0, constraint.value);
        }
      });
    }

    return {
      docs: items.map(item => ({
        id: item.id,
        data: () => item,
        exists: () => true
      })),
      size: items.length,
      empty: items.length === 0
    } as any;
  }
  return firestoreGetDocs(queryOrRef);
}
