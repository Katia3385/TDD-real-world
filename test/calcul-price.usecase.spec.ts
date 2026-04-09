import {describe, expect, test, beforeEach} from "vitest";


class CalculatePriceUseCase {
    constructor(private reductionGateway: ReductionGateway) {}
    async execute(products: {price: number, name: string, quantity: number}[], codes: string[] = []): Promise<number> {
       // return 0; Test1 Red
        // Test 1 : implémentation de return pour bien recuperer le prix de produit de test 1

            return products.reduce((total, p) => total + p.price * p.quantity, 0);
         //// pas de refactoring nécessaire ici
    }
}


interface ReductionGateway {
    getReductionByCode(code: string): Promise<{type: string, amount: number}>;
}


class StubReductionGateway implements ReductionGateway {
    public reduction: any;
    getReductionByCode(code: string): Promise<{type: string, amount: number}> {
        return Promise.resolve(this.reduction);
    }
}

describe("CalculatePriceUseCase", () => {
    let reductionGateway: StubReductionGateway;
    let calculatePrice: CalculatePriceUseCase;

    beforeEach(() => {
        reductionGateway = new StubReductionGateway();
        calculatePrice = new CalculatePriceUseCase(reductionGateway);
    });

    // Test 1 : un produit sans code promo
    test("1 produit sans code promo ", async () => {
        // Given
        const product = [{price: 10, name: "product1", quantity: 1}];
        // when
        const result=await calculatePrice.execute(product);
        // then
        expect(result).toBe(10);
    });
});