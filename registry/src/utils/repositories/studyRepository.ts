import type { StudyCourse, QuizSession } from '../../types';
import { STORE_COURSES, STORE_QUIZZES } from '../../registry/storeNames';

export function createStudyRepository(openDB: () => Promise<IDBDatabase>) {
    return {
        getAllCourses: async (): Promise<StudyCourse[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_COURSES)) return [];
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_COURSES, 'readonly');
                const store = transaction.objectStore(STORE_COURSES);
                const request = store.getAll();
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            });
        },
        saveCourse: async (course: StudyCourse): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_COURSES, 'readwrite');
            transaction.objectStore(STORE_COURSES).put(course);
        },
        deleteCourse: async (id: string): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_COURSES, 'readwrite');
            transaction.objectStore(STORE_COURSES).delete(id);
        },
        // --- Quiz / Practice Book ---
        getAllQuizzes: async (): Promise<QuizSession[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_QUIZZES)) return [];
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_QUIZZES, 'readonly');
                const store = transaction.objectStore(STORE_QUIZZES);
                const request = store.getAll();
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            });
        },
        saveQuiz: async (quiz: QuizSession): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_QUIZZES, 'readwrite');
            transaction.objectStore(STORE_QUIZZES).put(quiz);
        },
        deleteQuiz: async (id: string): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_QUIZZES, 'readwrite');
            transaction.objectStore(STORE_QUIZZES).delete(id);
        },
    };
}
