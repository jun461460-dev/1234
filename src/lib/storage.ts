import { WrongQuestion } from "../types";

const STORAGE_KEY = 'wrong_questions_book';

export function saveWrongQuestion(item: WrongQuestion) {
  const history = getWrongQuestions();
  const index = history.findIndex(q => q.id === item.id);
  
  let newHistory;
  if (index >= 0) {
    newHistory = [...history];
    newHistory[index] = item;
  } else {
    newHistory = [item, ...history];
  }
  
  localStorage.setItem(STORAGE_KEY, JSON.stringify(newHistory));
  return newHistory;
}

export function getWrongQuestions(): WrongQuestion[] {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
}

export function deleteWrongQuestions(ids: string[]) {
  const history = getWrongQuestions();
  const newHistory = history.filter(q => !ids.includes(q.id));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(newHistory));
  return newHistory;
}
