import {DateService, VraiDateService} from "@/DateService";
import {NotificationService} from "@/NotificationService";

export type ProductsType = "TSHIRT" | "PULL";

export type Product = {
  name: string;
  quantity: number;
  type: ProductsType;
  price: number;
};

export type Discount = {
  type: string;
  montant: number;
  typeProduit?: ProductsType;
};

export interface ReductionGateway {
    getReductionByCode(code: string): Promise<{type: string, amount: number,MontantMinExigible?: number}>;
}

export class CalculatePriceUseCase {
    constructor(private reductionGateway: ReductionGateway, private dateService: DateService = new VraiDateService(), private notificationService?: NotificationService) {}
    async execute(products: {price: number, name: string, quantity: number}[], codes: string[] = []): Promise<number> {
        // return 0; Test1 Red
        // Test 1 : implémentation de return pour bien recuperer le prix de produit de test 1
        let totalPrixProducts = products.reduce((sum, p) => sum + p.price * p.quantity, 0);

        for (const code of codes) {
            const reduction = await this.reductionGateway.getReductionByCode(code);
            if (reduction) {
                totalPrixProducts = this.appliquerReduction(reduction, totalPrixProducts, products);
            }
        }

        if (totalPrixProducts < 1) totalPrixProducts = 1;
        this.notificationService?.notify(totalPrixProducts);
        return totalPrixProducts;
    }

    private appliquerReduction(
        reduction: {type: string, amount: number, MontantMinExigible?: number},
        total: number,
        products: {price: number, name: string, quantity: number}[]
    ): number
    {
        switch (reduction.type) {
            case 'FIXE':
                if (!reduction.MontantMinExigible || total >= reduction.MontantMinExigible) {
                    return total - reduction.amount;
                }
                return total;
            case 'POURCENTAGE':
                return total - (reduction.amount / 100) * total;
            case '1OFFERT':
                return products.reduce((sum, p) => {
                    const paidQuantity = Math.ceil(p.quantity / 2);
                    return sum + p.price * paidQuantity;
                }, 0);
            case 'BLACKFRIDAY':
                if (this.dateService.isBlackFriday()) {
                    return total - (reduction.amount / 100) * total;
                }
                return total;
            default:
                return total;
        }
    }
}
