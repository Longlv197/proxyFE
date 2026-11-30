import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'

import axios from 'axios'

import useAxiosAuth from '@/hocs/useAxiosAuth'

// `enabled` (mặc định true) để nơi gọi TẮT hẳn request khi không được phép lấy danh sách NCC
// — cụ thể: site con KHÔNG được biết nguồn hàng, xem TableServiceType.tsx
export const useProviders = (params?: { search?: string; status?: string }, enabled: boolean = true) => {
  const axiosAuth = useAxiosAuth()
  const queryClient = useQueryClient()

  const query = useQuery({
    enabled,
    queryKey: ['providers', params?.search ?? '', params?.status ?? ''],
    queryFn: async () => {
      const searchParams = new URLSearchParams()

      if (params?.search) searchParams.set('search', params.search)
      if (params?.status) searchParams.set('status', params.status)

      const qs = searchParams.toString()
      const res = await axiosAuth.get(`/get-provider${qs ? `?${qs}` : ''}`)

      return res?.data?.data ?? res?.data ?? []
    },
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false
  })

  return {
    ...query,
    forceRefetch: () => queryClient.invalidateQueries({ queryKey: ['providers'] })
  }
}

// Hook để tạo mới nhà cung cấp
export const useCreateProvider = () => {
  const axiosAuth = useAxiosAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: any) => {
      const res = await axiosAuth.post('/add-provider', data)


return res?.data
    },
    onSuccess: () => {
      // Refresh lại danh sách providers sau khi tạo thành công
      queryClient.invalidateQueries({ queryKey: ['providers'] })
    }
  })
}

// Hook để cập nhật nhà cung cấp
export const useUpdateProvider = (providerId?: number) => {
  const axiosAuth = useAxiosAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: any) => {
      const res = await axiosAuth.post(`/edit-provider/${providerId}`, data)


return res?.data
    },
    onSuccess: () => {
      // Refresh lại danh sách providers sau khi cập nhật thành công
      queryClient.invalidateQueries({ queryKey: ['providers'] })
    }
  })
}

// Hook để xóa nhà cung cấp
export const useDeleteProvider = () => {
  const axiosAuth = useAxiosAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (providerId: number) => {
      const res = await axiosAuth.post(`/delete-provider/${providerId}`)


return res?.data
    },
    onSuccess: () => {
      // Refresh lại danh sách providers sau khi xóa thành công
      queryClient.invalidateQueries({ queryKey: ['providers'] })
    }
  })
}

// Hook để tạo QR code nạp tiền
export const useGenerateQrCode = () => {
  const axiosAuth = useAxiosAuth()

  return useMutation({
    mutationFn: async (data: { provider_code: string; amount: string | number }) => {
      const res = await axiosAuth.post('/create-topup-transaction', data)


return res?.data
    }
  })
}

export interface ProviderBalanceInfo {
  provider_id?: number
  balance: number | null
  currency: string
  success: boolean | null
  stale?: boolean
  message?: string
  fetched_at?: string | null
  checked_at?: string | null
  low_threshold?: number | null
}

// Lấy số dư NGAY từ NCC (nút làm mới) → cập nhật luôn cache bảng. Trả { success, data: ProviderBalanceInfo }
export const useProviderBalance = () => {
  const axiosAuth = useAxiosAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (providerCode: string) => {
      try {
        const res = await axiosAuth.get(`/provider-balance/${providerCode}`)

        return res?.data
      } catch (e: any) {
        // 422 vẫn mang số cũ (stale) + lý do lỗi → trả về để hiện, không ném
        if (e?.response?.data) return e.response.data
        throw e
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['providerBalances'] })
  })
}

// Số dư ĐÃ CACHE của mọi NCC có cấu hình (BE cập nhật 15 phút/lần) — map theo provider_code
export const useProviderBalances = () => {
  const axiosAuth = useAxiosAuth()

  return useQuery<Record<string, ProviderBalanceInfo>>({
    queryKey: ['providerBalances'],
    refetchInterval: 60_000,
    queryFn: async () => {
      const res = await axiosAuth.get('/provider-balances')

      return res?.data?.data || {}
    }
  })
}

export const formatProviderBalance = (amount: number | null | undefined, currency = 'VND') => {
  if (amount === null || amount === undefined) return '-'
  if (currency === 'VND') return `${new Intl.NumberFormat('vi-VN').format(amount)} đ`

  return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount)
}

// Hook lấy lịch sử giao dịch THẬT tại NCC (phân trang server-side). Trả { success, data, total, has_next }
export const useProviderApiTransactions = (
  providerCode?: string,
  page: number = 1,
  limit: number = 20,
  enabled: boolean = true
) => {
  const axiosAuth = useAxiosAuth()

  return useQuery({
    queryKey: ['providerApiTransactions', providerCode, page, limit],
    enabled: enabled && !!providerCode,
    retry: false,
    queryFn: async () => {
      const res = await axiosAuth.get(`/provider-transactions/${providerCode}`, { params: { page, limit } })

      return res?.data
    }
  })
}

// Khoảng ngày lọc giao dịch NCC — dạng dd-mm-yyyy (giống DateRangeFilter). Rỗng = toàn thời gian.
export type ProviderTxRange = { start?: string; end?: string }

// Báo cáo giao dịch THẬT tại NCC theo khoảng ngày → { summary, data }.
// NCC không lọc ngày được nên BE tự lật trang: khoảng gần đây ~1s, "toàn thời gian" có thể ~30s (BE cache 5 phút).
export const useProviderTransactionReport = (providerCode?: string, range: ProviderTxRange = {}, enabled: boolean = true) => {
  const axiosAuth = useAxiosAuth()

  return useQuery({
    queryKey: ['providerTransactionReport', providerCode, range.start, range.end],
    enabled: enabled && !!providerCode,
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const res = await axiosAuth.get(`/provider-transactions/${providerCode}/report`, { params: range, timeout: 90000 })

      return res?.data
    }
  })
}

// Hook để lấy lịch sử giao dịch nạp tiền của provider (lọc ngày tuỳ chọn)
export const useProviderTransactions = (providerId?: number | string, enabled: boolean = true, range: ProviderTxRange = {}) => {
  const axiosAuth = useAxiosAuth()

  return useQuery({
    queryKey: ['topupHistory', providerId, range.start, range.end],
    queryFn: async () => {
      if (!providerId) return []

      try {
        // Gọi API get-topup-history/{id} với path parameter
        const res = await axiosAuth.get(`/get-topup-history/${providerId}`, {
          params: range,
          timeout: 10000 // Timeout 10 giây
        })

        return res?.data?.data ?? res?.data ?? []
      } catch (error: any) {
        console.error('Error fetching topup history:', error)

        // Throw error để React Query có thể xử lý
        throw error
      }
    },
    enabled: enabled && !!providerId, // Chỉ gọi khi enabled và có providerId
    refetchOnMount: false, // Không refetch khi mount lại
    refetchOnWindowFocus: false, // Không refetch khi focus window
    staleTime: 5 * 60 * 1000, // Cache 5 phút
    retry: 1, // Chỉ retry 1 lần
    retryDelay: 1000
  })
}

// ─── HOOKS FOR PROVIDER STATISTICS & INVOICES (ADDED LATER) ───

// Hook lấy thống kê tổng hợp và trend của 1 provider
export const useProviderStatistics = (providerId?: number | string, dateFrom?: string, dateTo?: string, enabled: boolean = true) => {
  const axiosAuth = useAxiosAuth()

  return useQuery({
    queryKey: ['providerStatistics', providerId, dateFrom, dateTo],
    queryFn: async () => {
      if (!providerId) return null

      try {
        const params: any = {}
        if (dateFrom) params.date_from = dateFrom
        if (dateTo) params.date_to = dateTo

        const res = await axiosAuth.get(`/admin/provider-statistics/${providerId}`, { params })
        return res?.data?.data ?? null
      } catch (error) {
        console.error('Error fetching provider statistics:', error)
        throw error
      }
    },
    enabled: enabled && !!providerId,
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000
  })
}

// Hook lấy danh sách hoá đơn của 1 provider
export const useProviderInvoices = (providerId?: number | string, params?: any, enabled: boolean = true) => {
  const axiosAuth = useAxiosAuth()

  return useQuery({
    queryKey: ['providerInvoices', providerId, params],
    queryFn: async () => {
      if (!providerId) return []

      try {
        const res = await axiosAuth.get(`/admin/provider-invoices`, { 
          params: { provider_id: providerId, ...params } 
        })
        // Phân trang hoặc array
        return res?.data?.data ?? []
      } catch (error) {
        console.error('Error fetching provider invoices:', error)
        throw error
      }
    },
    enabled: enabled && !!providerId,
    refetchOnWindowFocus: false,
    staleTime: 2 * 60 * 1000
  })
}

// Hook lấy summary hoá đơn của provider
export const useProviderInvoiceSummary = (providerId?: number | string, enabled: boolean = true) => {
  const axiosAuth = useAxiosAuth()

  return useQuery({
    queryKey: ['providerInvoiceSummary', providerId],
    queryFn: async () => {
      if (!providerId) return null

      try {
        const res = await axiosAuth.get(`/admin/provider-invoices/summary`, { 
          params: { provider_id: providerId } 
        })
        return res?.data?.data ?? null
      } catch (error) {
        console.error('Error fetching provider invoice summary:', error)
        throw error
      }
    },
    enabled: enabled && !!providerId,
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000
  })
}

// Hook tạo hoá đơn
export const useCreateProviderInvoice = () => {
  const axiosAuth = useAxiosAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: any) => {
      const res = await axiosAuth.post('/admin/provider-invoices', data)
      return res?.data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['providerInvoices', variables.provider_id] })
      queryClient.invalidateQueries({ queryKey: ['providerInvoiceSummary', variables.provider_id] })
    }
  })
}

// Hook thanh toán hoá đơn
export const usePayProviderInvoice = (providerId?: number | string) => {
  const axiosAuth = useAxiosAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, data }: { id: string | number, data: any }) => {
      const res = await axiosAuth.put(`/admin/provider-invoices/${id}/pay`, data)
      return res?.data
    },
    onSuccess: () => {
      if (providerId) {
        queryClient.invalidateQueries({ queryKey: ['providerInvoices', providerId] })
        queryClient.invalidateQueries({ queryKey: ['providerInvoiceSummary', providerId] })
      } else {
        queryClient.invalidateQueries({ queryKey: ['providerInvoices'] })
      }
    }
  })
}

// Dashboard tổng hợp tất cả providers
export const useProviderDashboard = (dateFrom?: string, dateTo?: string, enabled = true) => {
  const axiosAuth = useAxiosAuth()

  return useQuery({
    queryKey: ['providerDashboard', dateFrom, dateTo],
    queryFn: async () => {
      const params: any = {}
      if (dateFrom) params.date_from = dateFrom
      if (dateTo) params.date_to = dateTo
      const res = await axiosAuth.get('/admin/provider-statistics/dashboard', { params })

      return res?.data?.data ?? null
    },
    enabled,
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000,
  })
}
