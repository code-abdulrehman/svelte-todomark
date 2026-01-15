declare global {
	namespace App {
		interface Locals {
			user: {
				id: string;
				email: string;
				name: string | null;
				theme: string;
			} | null;
		}
		// interface PageData {}
		// interface Platform {}
	}
	var prisma: import('@prisma/client').PrismaClient | undefined;
}

export { };
