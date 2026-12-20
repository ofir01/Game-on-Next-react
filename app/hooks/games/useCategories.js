"use client";
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { CategoriesService } from '../../../services/client/CategoriesService';


export const useCategories = () => {
  return useQuery({
    queryKey: ['categories'],
    queryFn: () => CategoriesService.getCategories(),
    staleTime: 1000 * 60 * 60, // אפשר אפילו שעה שלמה, קטגוריות לא משתנות לעיתים קרובות
  });
};




//מעדכן את הנתונים כאשר מתבצע שינוי
export const useCategoriesActions = () => {
  const queryClient = useQueryClient();

  function updateKey() {
    queryClient.invalidateQueries({ queryKey: ['categories'] });
  }
  // CREATE
  const createCategory = useMutation({
    mutationFn: (name) => CategoriesService.createCategory({ name }),
    onSuccess: () => {
      updateKey();
    },
  });


  // UPDATE
  const updateCategory = useMutation({
    mutationFn: ({ id, name }) =>
      CategoriesService.updateCategory(id, { name }),
    onSuccess: () => {
      updateKey();
      setTimeout(() => updateCategory.reset(), 1500);
    },
  });

  // DELETE
  const deleteCategory = useMutation({
    mutationFn: (id) => CategoriesService.deleteCategory(id),
    onSuccess: () => {
      updateKey();
      setTimeout(() => deleteCategory.reset(), 1500);
    },
  });


  return {
    createCategory,
    updateCategory,
    deleteCategory,
  };
};

