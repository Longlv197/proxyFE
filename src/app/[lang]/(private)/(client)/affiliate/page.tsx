'use client'

import { MousePointer, DollarSign, BanknoteArrowDown, TrendingUp, Wallet } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import AffiliatePage from '@/views/Client/Affiliate/AffiliatePage'
import BoxCustom from '@/components/UI/BoxCustom'
import WithdrawalTable from '@/views/Client/Affiliate/WithdrawalTable'
import { useAffiliate } from '@/hooks/apis/useAffiliate'
import { useTienTe } from '@/app/contexts/TienTeContext'

export default function Affiliate() {
  const { t } = useTranslation()
  const { data: affiliateData, isLoading } = useAffiliate()
  const { hien } = useTienTe()

  return (
    <>
      <div className='grid grid-cols-1 lg:grid-cols-10 gap-6'>
        <div className='lg:col-span-7'>
          {/* Stats Overview */}
          <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6 mb-8'>
            <BoxCustom>
              <div className='flex items-center justify-between'>
                <div>
                  <p className='text-sm text-gray-500 mb-1'>{t('affiliate.monthIncome')}</p>
                  <p className='text-2xl font-bold text-gray-900'>
                    {isLoading ? '...' : hien(affiliateData?.month ?? 0)}
                  </p>
                </div>
                <div className='w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center'>
                  <DollarSign className='w-6 h-6 text-green-500' />
                </div>
              </div>
            </BoxCustom>

            <BoxCustom>
              <div className='flex items-center justify-between'>
                <div>
                  <p className='text-sm text-gray-500 mb-1'>{t('affiliate.totalIncome')}</p>
                  <p className='text-2xl font-bold text-gray-900'>
                    {isLoading ? '...' : hien(affiliateData?.total ?? 0)}
                  </p>
                </div>
                <div className='w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center'>
                  <TrendingUp className='w-6 h-6 text-emerald-500' />
                </div>
              </div>
            </BoxCustom>

            <BoxCustom>
              <div className='flex items-center justify-between'>
                <div>
                  <p className='text-sm text-gray-500 mb-1'>{t('affiliate.affiliateBalance')}</p>
                  <p className='text-2xl font-bold text-gray-900'>
                    {isLoading ? '...' : hien(affiliateData?.affiliate_balance ?? 0)}
                  </p>
                  <p className='text-xs text-gray-400 mt-1'>{t('affiliate.withdrawNotSupported')}</p>
                </div>
                <div className='w-12 h-12 bg-teal-100 rounded-lg flex items-center justify-center'>
                  <Wallet className='w-6 h-6 text-teal-500' />
                </div>
              </div>
            </BoxCustom>

            <BoxCustom>
              <div className='flex items-center justify-between'>
                <div>
                  <p className='text-sm text-gray-500 mb-1'>{t('affiliate.referralCommission')}</p>
                  <p className='text-2xl font-bold text-gray-900'>
                    {isLoading ? '...' : `${affiliateData?.affiliate_percent ?? 0} %`}
                  </p>
                </div>
                <div className='w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center'>
                  <MousePointer className='w-6 h-6 text-blue-500' />
                </div>
              </div>
            </BoxCustom>
          </div>

          <AffiliatePage />
        </div>

        <div className='lg:col-span-3'>
          <BoxCustom>
            <h2 className='text-xl font-bold text-gray-900 mb-6 flex items-center'>
              <BanknoteArrowDown className='w-5 h-5 mr-2 text-orange-500' />
              {t('affiliate.withdrawalHistory')}
            </h2>

            <WithdrawalTable />
          </BoxCustom>
        </div>
      </div>
    </>
  )
}
