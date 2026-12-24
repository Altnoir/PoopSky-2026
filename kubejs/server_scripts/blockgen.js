ServerEvents.recipes(event => {
    event.custom(
        {
            "type": "cobblegengalore:blockgen",
            "result": {
                "id": 'poopsky:poop_block',
                "count": 1
            },
            "speed": 2,
            "left": {
                "Name": "poopsky:urine"
            },
            "right": {
                "Name": "poopsky:urine"
            }
        }
    )
})