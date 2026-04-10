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
    //Test2 on test many products avec plsrs quantites
    test("2 produits many quantities no promo pour l'instant ", async () => {
        //Given
        const products = [
            {price: 10, name: "product1", quantity: 2},
            {price: 5, name: "product2", quantity: 3}
        ];
        //When
        const result = await calculatePrice.execute(products);
        //Then
        expect(result).toBe(35);
    });
    // Test 3 : un produit avec code promo de réduction fixe
    test("1 produit avec code promo reduction fixe", async () => {
        // Given
        const products = [{price: 100, name: "product1", quantity: 1}];
        reductionGateway.reduction = {type: "FIXED", amount: 30};

        // When
        const result = await calculatePrice.execute(products, ["code30"]);

        // Then
        expect(result).toBe(70);
    });

});