from django.core.management.base import BaseCommand
from core.models import Branch

class Command(BaseCommand):
    help = 'Automatically populates the database with all 55 official Akufada Micro Finance branches'

    def handle(self, *args, **options):
        branch_data = [
            ("Debirebirhan", "Debrebirhan"),
            ("Dr Kebede Michel", "Chacha"),
            ("St, Krstos Semra", "Hageremariam"),
            ("Tesfa Gebresilassie", "Mettehbla"),
            ("Matias Zefetegar", "Arerti"),
            ("Pr. Asrat Woldeyes", "Balchi"),
            ("Abune Ephrem", "Debrebirhan"),
            ("Abune Zenamarkos", "Enewari"),
            ("Antsokiya", "Mekoy"),
            ("Shewarobit", "Shewarobit"),
            ("Deneba", "Deneba"),
            ("Molale", "Molale"),
            ("Mehalmeda", "Mehalmeda"),
            ("Wossen", "Wossen"),
            ("Bahirdar", "Bahirdar"),
            ("Hawassa", "Hawassa"),
            ("Ginager", "Ginager"),
            ("Fitawrari Gebeyehu", "Debrebirhan"),
            ("Nigus Sahilesilassie", "Ankober"),
            ("Rassa", "Rassa"),
            ("Zemero", "Zemero"),
            ("Hanamariam", "Hanamariam"),
            ("Ghion", "Bahirdar Abay mado"),
            ("Tana", "Bahirdar"),
            ("Kombolcha", "Kombolcha"),
            ("Tsadkanie mariam", "Seladingay"),
            ("Wolkitie", "Wolkitie"),
            ("Wolayta sodo", "Wolayta sodo"),
            ("Dagnachew worku", "Debresina"),
            ("Arat Kilo", "Arat Kilo"),
            ("Belbelit Eyesus", "Lemi"),
            ("Butajira", "Butajira"),
            ("Dilla", "Dilla"),
            ("Gondar", "Gondar"),
            ("Saris", "Saris"),
            ("Adama", "Adama"),
            ("Diredawa", "Diredawa"),
            ("Legehar", "Legehar"),
            ("Akaki", "Akaki"),
            ("Asela", "Asela"),
            ("Abune Baslios", "Mida Meragna"),
            ("Ofina", "Alemketema"),
            ("Dessie Aba mefkerieseb", "Dessie"),
            ("Bulga", "Bulga"),
            ("Autobus Tera", "Autobus Tera"),
            ("CMC", "CMC michael"),
            ("Debremarkos", "Debremarkos"),
            ("Finoteselam", "Finoteselam"),
            ("Injibara", "Injibara"),
            ("Wereta", "Wereta"),
            ("Fasiledus", "Gondar"),
            ("Arbaminch", "Arbaminch"),
            ("Buee", "Buee"),
            ("Epheson", "Ataye"),
            ("Woldiya", "Woldiya")
        ]

        created_count = 0
        updated_count = 0

        for index, (name, address) in enumerate(branch_data, start=1):
            branch_code = f"BR{index:03d}"
            
            # Key lookup by 'code' prevents unique constraint violations entirely
            branch, created = Branch.objects.update_or_create(
                code=branch_code,
                defaults={'name': name, 'location': address}
            )
            
            if created:
                created_count += 1
            else:
                updated_count += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Successfully seeded all branches! Created: {created_count}, Updated: {updated_count}"
            )
        )