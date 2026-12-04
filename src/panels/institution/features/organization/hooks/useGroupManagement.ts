import { useState, useCallback } from 'react';
import type { Branch } from '../types/group';

interface UseGroupManagementState {
  branches: Branch[];
  selectedBranchIds: Set<string>;
  isLoading: boolean;
  error: string | null;
  showDeleteConfirm: boolean;
  branchToDelete: Branch | null;
}

interface UseGroupManagementActions {
  setBranches: (branches: Branch[]) => void;
  toggleSelectBranch: (branchId: string) => void;
  selectAll: (branches: Branch[]) => void;
  deselectAll: () => void;
  createBranch: (branch: Omit<Branch, 'id' | 'createdAt'>) => Promise<void>;
  updateBranch: (id: string, data: Partial<Branch>) => Promise<void>;
  deleteBranch: (id: string) => Promise<void>;
  deleteSelected: () => Promise<void>;
  confirmDelete: (branch: Branch) => void;
  cancelDelete: () => void;
  setError: (error: string | null) => void;
  clearSelection: () => void;
}

export function useGroupManagement(
  initialBranches: Branch[]
): UseGroupManagementState & UseGroupManagementActions {
  const [branches, setBranches] = useState<Branch[]>(initialBranches);
  const [selectedBranchIds, setSelectedBranchIds] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [branchToDelete, setBranchToDelete] = useState<Branch | null>(null);

  const toggleSelectBranch = useCallback((branchId: string) => {
    setSelectedBranchIds((prev) => {
      const updated = new Set(prev);
      if (updated.has(branchId)) {
        updated.delete(branchId);
      } else {
        updated.add(branchId);
      }
      return updated;
    });
  }, []);

  const selectAll = useCallback((items: Branch[]) => {
    setSelectedBranchIds(new Set(items.map((b) => b.id)));
  }, []);

  const deselectAll = useCallback(() => {
    setSelectedBranchIds(new Set());
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedBranchIds(new Set());
  }, []);

  const createBranch = useCallback(
    async (data: Omit<Branch, 'id' | 'createdAt'>) => {
      try {
        setIsLoading(true);
        setError(null);
        // Simulate async operation
        const newBranch: Branch = {
          ...data,
          id: `branch-${Date.now()}`,
          createdAt: new Date().toISOString(),
        };
        setBranches((prev) => [...prev, newBranch]);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to create branch';
        setError(message);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const updateBranch = useCallback(
    async (id: string, data: Partial<Branch>) => {
      try {
        setIsLoading(true);
        setError(null);
        setBranches((prev) =>
          prev.map((b) => (b.id === id ? { ...b, ...data } : b))
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to update branch';
        setError(message);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const deleteBranch = useCallback(async (id: string) => {
    try {
      setIsLoading(true);
      setError(null);
      setBranches((prev) => prev.filter((b) => b.id !== id));
      setSelectedBranchIds((prev) => {
        const updated = new Set(prev);
        updated.delete(id);
        return updated;
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete branch';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const deleteSelected = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      setBranches((prev) =>
        prev.filter((b) => !selectedBranchIds.has(b.id))
      );
      setSelectedBranchIds(new Set());
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete branches';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [selectedBranchIds]);

  const confirmDelete = useCallback((branch: Branch) => {
    setBranchToDelete(branch);
    setShowDeleteConfirm(true);
  }, []);

  const cancelDelete = useCallback(() => {
    setShowDeleteConfirm(false);
    setBranchToDelete(null);
  }, []);

  return {
    branches,
    selectedBranchIds,
    isLoading,
    error,
    showDeleteConfirm,
    branchToDelete,
    setBranches,
    toggleSelectBranch,
    selectAll,
    deselectAll,
    createBranch,
    updateBranch,
    deleteBranch,
    deleteSelected,
    confirmDelete,
    cancelDelete,
    setError,
    clearSelection,
  };
}
